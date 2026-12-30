"use client";

import { useId, useRef, useState } from "react";
import { inquiryErrorMessage } from "@/lib/inquiry-validate";
import { MAX_MESSAGE_CHARS } from "@/lib/inquiry-limits";
import { nextAttempt, type SubmitSession } from "@/lib/inquiry-dedup";
import { postInquiry } from "@/lib/inquiry-client";
import type { Dictionary } from "@/lib/dictionary";
import CountryPicker from "@/components/CountryPicker";
import { COUNTRIES, type Country } from "@/lib/countries";
import { useAssignedSales } from "../useAssignedSales";
import NoJsInquiryHelp from "../NoJsInquiryHelp";
import PrivacyConsent from "@/components/PrivacyConsent";

// Partner / collaboration recruitment form. Until 2026-12 this was a bare
// <form> with no submit logic, so a submit just appended every field to the
// URL as a GET query and the lead was lost (one real partner inquiry went this
// way). It now POSTs to the SAME /api/inquiry route as the contact and quick
// forms — identical capture (Bitable 台账 first, then Feishu/email) — tagged
// source "collaborate" so the sales team can tell partner leads apart in the
// 台账, the Feishu alert and Umami.
const INQUIRY_ENDPOINT = "/api/inquiry";
const FALLBACK_EMAILS = ["lunan@jdradiator.com", "kevin@jdradiator.com"];
const FORM_LOCATION = "collaborate";

// Partnership type is sent as its own field `collab_type` (option value);
// the server maps it to the English label the sales team reads (COLLAB_TYPES
// in lib/inquiry-validate.ts) after checking the visitor's own message length
// (audit B16).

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

// Visible field label (audit B12).
const labelCls = "block text-sm font-semibold text-gray-700 mb-1.5";

const inputCls =
  "ym-disable-keys p-3 border border-gray-300 rounded-lg w-full focus:border-[var(--jd-orange)] focus:outline-none transition-colors";

export function CollaborateForm({
  c,
  t,
  locale,
  countryDict,
}: {
  c: Dictionary["collaborate"];
  // Shared form status strings (sending / success / error / country required).
  t: Pick<
    Dictionary["contact"],
    "formSending" | "formSuccess" | "formError" | "formNoJsHelp"
  >;
  locale: string;
  countryDict: { countrySearchPlaceholder: string; countryOther: string };
}) {
  const [status, setStatus] = useState<Status>("idle");
  // Field ids for the visible labels (audit B12).
  const fid = useId();
  // Server-provided localized text for 429 (rate limit); else the generic error.
  const [errMsg, setErrMsg] = useState("");
  const [country, setCountry] = useState<Country | null>(null);
  // `mounted` doubles as the hydration gate: the submit button stays disabled
  // until React has hydrated, so a pre-hydration tap can never fall through to
  // a native form submit.
  const { sales, mounted } = useAssignedSales();
  // One submit key per form fill, reused by every retry (F1-P1-06).
  const submitSession = useRef<SubmitSession | null>(null);
  // Characters typed so far → "n characters left" under the textarea (B16).
  const [msgLen, setMsgLen] = useState(0);

  const lastBlocked = useRef(0);
  function onInvalid(e: React.FormEvent<HTMLFormElement>) {
    const now = Date.now();
    if (now - lastBlocked.current < 1000) return;
    lastBlocked.current = now;
    const field = (e.target as HTMLInputElement | null)?.name || "unknown";
    track("inquiry_blocked", {
      reason: "required_empty",
      field,
      form_location: FORM_LOCATION,
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = new FormData(form);

    // Honeypot: bots fill hidden fields, humans never do. Silently "succeed",
    // but count it so a real visitor wrongly caught here would show in Umami.
    if (raw.get("_gotcha")) {
      track("honeypot_hit", { form_location: FORM_LOCATION });
      setStatus("success");
      return;
    }

    const interest = ((raw.get("interest") as string) || "").trim();
    const message = ((raw.get("message") as string) || "").trim();

    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const payload = {
      name: ((raw.get("name") as string) || "").trim(),
      email: ((raw.get("email") as string) || "").trim(),
      company: ((raw.get("company") as string) || "").trim(),
      country: country?.en ?? "", // canonical English country name
      message,
      collab_type: interest,
      page: path,
      locale: path.split("/")[1] || locale,
      source: FORM_LOCATION,
      shown_sales: sales.name,
    };

    setStatus("sending");
    track("inquiry_attempt", { country: country?.en ?? "", form_location: FORM_LOCATION });

    submitSession.current = nextAttempt(submitSession.current);
    const r = await postInquiry(INQUIRY_ENDPOINT, payload, submitSession.current);
    const httpStatus = r.status;
    const captured = r.json.ok === true;
    // Server-provided localized text (429 rate limit, 400/422 validation), or
    // our own "timed out — try again" (F1-P1-05).
    setErrMsg(
      r.timedOut
        ? inquiryErrorMessage("timeout", locale)
        : !captured && r.json.message
          ? r.json.message
          : "",
    );
    if (captured) submitSession.current = null;

    if (!captured) {
      track("inquiry_failed", {
        status: httpStatus,
        country: country?.en ?? "",
        form_location: FORM_LOCATION,
      });
      setStatus("error");
      return;
    }

    if (r.json.track !== false) {
      track("inquiry", { form_location: FORM_LOCATION });
      // Separate Yandex goal: partner leads must NOT count toward the customer
      // "inquiry" goal that Direct's cost-per-lead is computed from.
      try {
        (
          window as unknown as { ym?: (id: number, m: string, g: string) => void }
        ).ym?.(110104115, "reachGoal", "partner_inquiry");
      } catch {}
    }
    setStatus("success");
    form.reset();
    setCountry(null);
    setMsgLen(0);
  }

  if (status === "success") {
    return (
      <div className="bg-gray-50 rounded-2xl p-8 lg:p-12 flex items-center justify-center min-h-[300px]">
        <p role="status" className="text-lg font-semibold text-[var(--jd-dark)] text-center">{t.formSuccess}</p>
      </div>
    );
  }

  return (
    // method="post": defence in depth — if this form were ever submitted
    // natively (no JS), the fields must never land in the URL / access logs;
    // `action` sends it to a localized "contact us directly" page instead of
    // the blank 405 Vercel returns for a POST to a static page.
    <form
      method="post"
      action={`/api/inquiry/nojs?lang=${locale}&from=${FORM_LOCATION}`}
      onSubmit={onSubmit}
      onInvalidCapture={onInvalid}
      className="bg-gray-50 rounded-2xl p-8 lg:p-12"
    >
      {/* Whole form locked while sending. */}
      <fieldset disabled={status === "sending"} className="contents">
      {/* Persistent visible labels (audit B12). */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5 sm:items-end">
        <div>
          <label htmlFor={`${fid}-name`} className={labelCls}>{c.formName}</label>
          <input id={`${fid}-name`} name="name" required autoComplete="name" className={inputCls} />
        </div>
        <div>
          <label htmlFor={`${fid}-email`} className={labelCls}>{c.formEmail}</label>
          <input id={`${fid}-email`} name="email" type="email" required autoComplete="email" className={inputCls} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-1 sm:items-end">
        <div>
          <label htmlFor={`${fid}-company`} className={labelCls}>{c.formCompany}</label>
          <input id={`${fid}-company`} name="company" autoComplete="organization" className={inputCls} />
        </div>
        <div>
        <label htmlFor={`${fid}-country`} className={labelCls}>{countryDict.countrySearchPlaceholder}</label>
        <CountryPicker
          id={`${fid}-country`}
          value={country}
          onChange={(v) => {
            setCountry(v);
          }}
          locale={locale}
          dict={countryDict}
          showFactor={false}
          className={`w-full p-3 border rounded-lg bg-white focus:border-[var(--jd-orange)] focus:outline-none transition-colors border-gray-300`}
        />
        </div>
      </div>
      <div className="mb-5" />
      <label htmlFor={`${fid}-interest`} className={labelCls}>{c.formInterest}</label>
      <select id={`${fid}-interest`} name="interest" defaultValue="" className={`${inputCls} mb-5 text-gray-500`}>
        <option value="">{c.formInterest}</option>
        <option value="export">{c.formInterestExport}</option>
        <option value="oem">{c.formInterestOem}</option>
        <option value="distributor">{c.formInterestDistributor}</option>
        <option value="accessories">{c.formInterestAccessories}</option>
        <option value="other">{c.formInterestOther}</option>
      </select>
      <label htmlFor={`${fid}-message`} className={labelCls}>{c.formMessageLabel}</label>
      <textarea
        id={`${fid}-message`}
        name="message"
        placeholder={c.formMessage}
        rows={5}
        maxLength={MAX_MESSAGE_CHARS}
        aria-describedby="collab-message-left"
        onChange={(e) => setMsgLen(e.currentTarget.value.length)}
        className={`${inputCls} mb-1`}
      />
      <p id="collab-message-left" className="text-xs text-gray-500 text-right mb-5">
        {c.formCharsLeft.replace("{n}", String(Math.max(0, MAX_MESSAGE_CHARS - msgLen)))}
      </p>

      {/* Honeypot — hidden from humans, catches bots. */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <button
        type="submit"
        disabled={!mounted || status === "sending"}
        data-umami-event="collaborate_submit"
        className="w-full h-12 bg-[var(--jd-red)] text-white font-extrabold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-60"
      >
        {status === "sending" ? t.formSending : c.formSubmit}
      </button>
      <NoJsInquiryHelp mounted={mounted} locale={locale} from={FORM_LOCATION} label={t.formNoJsHelp} />
      <PrivacyConsent locale={locale} className="text-center" />
      {status === "error" && (
        <p role="alert" className="text-red-600 text-sm mt-3 text-center">
          {errMsg || t.formError}{" "}
          {FALLBACK_EMAILS.map((em, i) => (
            <span key={em}>
              {i > 0 && " / "}
              <a href={`mailto:${em}`} className="underline font-semibold">
                {em}
              </a>
            </span>
          ))}
        </p>
      )}
      </fieldset>
    </form>
  );
}
