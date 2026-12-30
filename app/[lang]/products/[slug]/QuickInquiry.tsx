"use client";

import { gaEvent } from "@/lib/ga";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import PrivacyConsent from "@/components/PrivacyConsent";
import { phoneOnlyHint } from "@/lib/phone-only-hint";
import { MIN_PHONE_DIGITS, phoneDigitCount } from "@/lib/phone-normalize";
import { inquiryErrorMessage } from "@/lib/inquiry-validate";
import { nextAttempt, type SubmitSession } from "@/lib/inquiry-dedup";
import { postInquiry } from "@/lib/inquiry-client";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionary";
import CountryPicker from "@/components/CountryPicker";
import { COUNTRIES, countryByIso, type Country } from "@/lib/countries";
import { useAssignedSales } from "../../useAssignedSales";
import { CopyEmailButton, useMailtoBuilder } from "../../ContactContext";
import NoJsInquiryHelp from "../../NoJsInquiryHelp";

// First-screen, one-step quick inquiry for product pages. Minimal friction:
// name + (email OR WhatsApp) + a one-line requirement, submitted in place with
// NO page jump. It POSTs to the SAME server route as the full contact form
// (/api/inquiry), so capture is identical — the lead is pushed to Feishu
// (app-token push AND/OR group webhook) with best-effort email backup, and the
// Umami "inquiry" event fires only on a real, server-confirmed capture (so the
// daily report still counts genuine leads). The detailed form with file
// attachments remains available via the "full quote request" link below.
const INQUIRY_ENDPOINT = "/api/inquiry";
const FALLBACK_EMAILS = ["lunan@jdradiator.com", "kevin@jdradiator.com"];

type Status = "idle" | "sending" | "error" | "success";

// Umami custom event, swallowed on any tracker error. Payloads never carry
// name / email / phone (privacy).
function track(name: string, data?: Record<string, unknown>) {
  try {
    (
      window as unknown as {
        umami?: { track: (n: string, d?: Record<string, unknown>) => void };
      }
    ).umami?.track(name, data);
  } catch {}
}

export default function QuickInquiry({
  locale,
  model,
  t,
  countryDict,
  initialCountryCode = null,
  location = "detail",
  compact = false,
}: {
  locale: Locale;
  model: string;
  t: Dictionary["contact"]["quickInquiry"];
  // Minimal dict for the shared CountryPicker (search placeholder + "Other").
  // countryLabel = the visible field label; countrySearchPlaceholder stays the
  // in-box hint (they used to share one string, so the label read "Search country…").
  countryDict: { countryLabel: string; countrySearchPlaceholder: string; countryOther: string };
  // IP-geo pre-selected country code (editable). Null = no pre-selection.
  initialCountryCode?: string | null;
  // Where this form instance is rendered. Drives attribution so the
  // placements never merge: the products LISTING page (first screen, where paid
  // traffic actually lands) vs. a product DETAIL page vs. the HOMEPAGE hero
  // #quick-inquiry section. Store二 needs per-page conversion, so we tag the
  // Umami "inquiry" event with form_location AND split the server-side payload
  // source. Defaults to "detail" to keep the existing detail-page usage
  // byte-for-byte unchanged.
  // "opt" = the RU wholesale paid-ad landing page (/ru/opt, 2026-12-21).
  location?: "list" | "detail" | "home" | "opt";
  // Compact first-screen variant (/ru/opt): no lead line, no visible country
  // picker (the IP-preselected country is still sent), no "full form" link,
  // and the contact field is phone-first (inputMode=tel). Same endpoint,
  // payload shape and tracking as every other placement.
  compact?: boolean;
}) {
  const [status, setStatus] = useState<Status>("idle");
  // Field ids for the visible labels (audit B12).
  const fid = useId();
  const labelCls = "block jd-meta text-gray-600 mb-1";
  // Server-provided localized text for 429 (rate limit); else the generic error.
  const [errMsg, setErrMsg] = useState("");
  const mailto = useMailtoBuilder();
  const [hint, setHint] = useState("");
  // Assigned salesperson shown to this visitor — sent as `shown_sales` so the
  // inquiry card/email records who the lead actually saw (per-visitor rotation).
  // `mounted` doubles as the hydration gate for the submit button (see below).
  const { sales, mounted } = useAssignedSales();
  const [country, setCountry] = useState<Country | null>(
    initialCountryCode
      ? (COUNTRIES.find((c) => c.code === initialCountryCode) ?? null)
      : null,
  );
  const countryTouched = useRef(false);
  // One submit key per form fill, reused by every retry (F1-P1-06).
  const submitSession = useRef<SubmitSession | null>(null);
  // No country chosen yet → preselect from the visitor's IP country (edge geo
  // cookie `jd_cc` set by middleware; bots/unknown IP get none, and a country we
  // don't carry is ignored) — same source and rule as ContactForm. Read on the
  // client so the product pages stay statically generated. Editable.
  useEffect(() => {
    if (countryTouched.current || country) return;
    // document.cookie can throw in cookie-blocked contexts (F6-P1-07): no
    // preselect then, the visitor picks the country themselves.
    let m: RegExpMatchArray | null = null;
    try {
      m = document.cookie.match(/(?:^|;\s*)jd_cc=([A-Za-z]{2})(?:;|$)/);
    } catch {}
    const ip = m ? countryByIso(m[1]) : null;
    if (ip) setCountry(ip);
    // Mount-only: later changes are driven by the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The submit button's data-umami-event="quick_inquiry_submit" counts every
  // TAP, including taps the browser's required-field check or the country
  // check stop before any request is sent (2026-12-12: 10 Yandex taps with no
  // inquiry were all of this kind — no server, group or ledger record). These
  // two events make each tap explainable from Umami alone:
  //   inquiry_blocked {reason, field?} — stopped client-side, nothing sent
  //   inquiry_failed  {status|network}  — POST sent but not captured
  // `invalid` fires once per invalid field, so report only the first per tap.
  const lastBlocked = useRef(0);
  function onInvalid(e: React.FormEvent<HTMLFormElement>) {
    const now = Date.now();
    if (now - lastBlocked.current < 1000) return;
    lastBlocked.current = now;
    const field = (e.target as HTMLInputElement | null)?.name || "unknown";
    track("inquiry_blocked", {
      reason: "required_empty",
      field,
      form_location: location,
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = new FormData(form);

    // Honeypot: bots fill hidden fields, humans never do. Silently "succeed",
    // but count it so a real visitor wrongly caught here would show in Umami.
    if (raw.get("_gotcha")) {
      track("honeypot_hit", { form_location: location });
      setStatus("success");
      return;
    }

    const contact = ((raw.get("contact") as string) || "").trim();
    // One field accepts either an email or a WhatsApp/phone number. Route it to
    // the right server field by a simple shape check so attribution stays clean.
    // Compact (phone-first) variant: only a real-looking address counts as an
    // email, so a Telegram "@handle" gets the clear phone-number hint instead
    // of an "invalid email" error.
    const isEmail = compact
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
      : contact.includes("@");

    // A phone/WhatsApp number needs at least 6 digits (same rule as the server).
    if (contact && !isEmail && phoneDigitCount(contact) < MIN_PHONE_DIGITS) {
      setErrMsg(inquiryErrorMessage("invalid_phone", locale));
      setStatus("error");
      return;
    }

    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const payload = {
      name: ((raw.get("name") as string) || "").trim(),
      email: isEmail ? contact : "",
      phone: isEmail ? "" : contact,
      country: country?.en ?? "", // canonical English country name
      message: ((raw.get("requirement") as string) || "").trim(),
      page: path,
      locale: path.split("/")[1] || locale,
      source:
        location === "list"
          ? "products_list_quick"
          : location === "home"
            ? "home_quick"
            : location === "opt"
              ? "ru_opt_quick"
              : `product_quick:${model}`,
      shown_sales: sales.name,
    };

    setErrMsg("");
    setStatus("sending");

    // inquiry_attempt 埋点: fires on every real submit BEFORE the POST, carrying
    // ONLY country (no email/phone — privacy).
    track("inquiry_attempt", { country: country?.en ?? "", form_location: location });

    submitSession.current = nextAttempt(submitSession.current);
    const r = await postInquiry(INQUIRY_ENDPOINT, payload, submitSession.current);
    const j = r.json;
    const httpStatus = r.status;
    const captured = j.ok === true;
    // Server-provided localized text (429 rate limit, 400/422 validation), or
    // our own "timed out — try again" (F1-P1-05).
    setErrMsg(
      r.timedOut ? inquiryErrorMessage("timeout", locale) : !captured && j.message ? j.message : "",
    );
    setHint(captured && j.phoneOnly ? phoneOnlyHint(payload.locale) : "");
    if (captured) submitSession.current = null;

    if (!captured) {
      // status 0 = the request never got a response (offline / blocked /
      // aborted); 200 here = a non-JSON or ok:false body.
      track("inquiry_failed", {
        status: httpStatus,
        country: country?.en ?? "",
        form_location: location,
      });
    }

    if (captured) {
      // track:false = filed as 运输物流, not a lead: no conversion events.
      if (j.track !== false) {
        track("inquiry", { form_location: location });
        // GA4 key event (success-only, same signal as Umami "inquiry").
        gaEvent("generate_lead", { form_location: location });
        try {
          (
            window as unknown as { ym?: (id: number, m: string, g: string) => void }
          ).ym?.(110104115, "reachGoal", "inquiry");
        } catch {}
      }
      setStatus("success");
      form.reset();
      setCountry(null);
    } else {
      setStatus("error");
    }
  }

  const noJsFrom = location === "home" ? "home" : location === "opt" ? "opt" : "product";

  if (status === "success") {
    return (
      <div role="status" className="rounded-lg border border-[#F1E7DC] bg-[#FFFBF6] p-6">
        <p className="text-base font-semibold text-[var(--jd-dark)]">
          {t.success}
        </p>
        {hint && <p className="text-sm text-gray-600 mt-2">{hint}</p>}
      </div>
    );
  }

  return (
    // method="post" + a submit button disabled until hydration: a native
    // (pre-JS) submit must never put name/contact into the URL. `action` =
    // no-JS safety net → localized "contact us directly" page.
    <form
      method="post"
      action={`/api/inquiry/nojs?lang=${locale}&from=${noJsFrom}`}
      onSubmit={onSubmit}
      onInvalidCapture={onInvalid}
      className="rounded-lg border border-[#F1E7DC] bg-[#FFFBF6] p-5 lg:p-6"
    >
      {/* Whole form locked while sending. */}
      <fieldset disabled={status === "sending"} className="contents">
      <p className="text-[var(--jd-dark)] mb-1 jd-card">{t.title}</p>
      {compact ? <div className="mb-2" /> : <p className="text-gray-600 mb-4 jd-body">{t.lead}</p>}

      {/* Persistent visible labels (audit B12): placeholders vanished once
          typing started, so a filled form could not be re-checked. */}
      <div className={`grid grid-cols-1 gap-3 mb-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div>
          <label htmlFor={`${fid}-name`} className={labelCls}>{t.name}</label>
          <input
            id={`${fid}-name`}
            name="name"
            required
            autoComplete="name"
            className="ym-disable-keys p-3 border border-gray-300 rounded w-full bg-white jd-input"
          />
        </div>
        <div>
          <label htmlFor={`${fid}-contact`} className={labelCls}>{t.contact}</label>
          <input
            id={`${fid}-contact`}
            name="contact"
            required
            {...(compact ? { type: "tel", inputMode: "tel" as const, autoComplete: "tel" } : {})}
            className="ym-disable-keys p-3 border border-gray-300 rounded w-full bg-white jd-input"
          />
        </div>
      </div>

      {/* 目标国 — optional, searchable, IP-preselected & editable. Kept minimal
          (single added field) to protect mobile conversion. */}
      <div className={compact ? "hidden" : "mb-1"}>
        <label htmlFor={`${fid}-country`} className={labelCls}>{countryDict.countryLabel}</label>
        <CountryPicker
          id={`${fid}-country`}
          value={country}
          onChange={(c) => {
            countryTouched.current = true;
            setCountry(c);
          }}
          locale={locale}
          dict={countryDict}
          showFactor={false}
          className={`w-full p-3 border rounded bg-white border-gray-300`}
        />
      </div>
      {!compact && <div className="mb-3" />}

      <label htmlFor={`${fid}-req`} className={labelCls}>{t.requirement}</label>
      <input
        id={`${fid}-req`}
        name="requirement"
        className="ym-disable-keys p-3 border border-gray-300 rounded w-full bg-white mb-3 jd-input"
      />

      {/* Honeypot — hidden from humans, catches bots. */}
      <input
        type="text"
        name="_gotcha"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="ym-disable-keys hidden"
      />

      <button
        type="submit"
        disabled={!mounted || status === "sending"}
        data-umami-event="quick_inquiry_submit"
        data-umami-event-src={
          location === "list"
            ? "products_list"
            : location === "home"
              ? "home"
              : location === "opt"
                ? "ru_opt"
                : "product"
        }
        className="w-full min-h-12 bg-[var(--jd-red)] text-white jd-action rounded hover:bg-orange-700 transition-colors disabled:opacity-60"
      >
        {status === "sending" ? t.sending : t.submit}
      </button>
      <NoJsInquiryHelp
        mounted={mounted}
        locale={locale}
        from={noJsFrom}
        label={t.noJsHelp}
      />
      <PrivacyConsent locale={locale} />

      {status === "error" && (
        <p role="alert" className="text-red-600 jd-small mt-3">
          {errMsg || t.error}{" "}
          {FALLBACK_EMAILS.map((em, i) => (
            <span key={em}>
              {i > 0 && " / "}
              <a href={mailto(em)} className="underline font-semibold">
                {em}
              </a>
              <CopyEmailButton email={em} src="quick_inquiry_error" variant="inline" />
            </span>
          ))}
        </p>
      )}

      {!compact && (
        <Link
          href={`/${locale}/contact`}
          data-umami-event="contact_click"
          data-umami-event-src="product_quick_full"
          className="block jd-meta text-[var(--jd-red)] hover:underline mt-4"
        >
          {t.full}
        </Link>
      )}
      </fieldset>
    </form>
  );
}
