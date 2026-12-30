"use client";

import PrivacyConsent from "@/components/PrivacyConsent";
import { gaEvent } from "@/lib/ga";
import { useEffect, useId, useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionary";
import { phoneOnlyHint } from "@/lib/phone-only-hint";
import CountryPicker from "@/components/CountryPicker";
import { COUNTRIES, countryByIso, type Country } from "@/lib/countries";
import { dialCodeFor } from "@/lib/dial-codes";
import { MIN_PHONE_DIGITS, phoneDigitCount } from "@/lib/phone-normalize";
import { inquiryErrorMessage } from "@/lib/inquiry-validate";
import { MAX_DOCS, MAX_FILE_BYTES, MAX_IMAGES } from "@/lib/inquiry-limits";
import { nextAttempt, type SubmitSession } from "@/lib/inquiry-dedup";
import { postInquiry } from "@/lib/inquiry-client";
import { useAssignedSales } from "../useAssignedSales";
import { CopyEmailButton, useMailtoBuilder } from "../ContactContext";
import NoJsInquiryHelp from "../NoJsInquiryHelp";

// Inquiries POST to our OWN server route first (same-origin → we can read the
// REAL result). That route guarantees capture by pushing the lead to Feishu the
// instant it arrives, so a lead can never be silently lost the way it was on
// 2026-09-22 (form had been repointed to an un-activated FormSubmit inbox, which
// held every submission — and the old no-cors call showed "success" anyway).
const INQUIRY_ENDPOINT = "/api/inquiry";
// Attachments (if any) are sent AFTER the inquiry is captured, one file per
// request, to /api/inquiry/files → Feishu group. One file per request keeps each
// body under Vercel's ~4.5 MB serverless limit. Best-effort: never gates success.
const FILES_ENDPOINT = "/api/inquiry/files";
// Direct fallback shown if BOTH channels fail, so the visitor can still reach us.
// Dual outward inboxes (Lu 2026-09-30): show both addresses.
const FALLBACK_EMAILS = ["lunan@jdradiator.com", "kevin@jdradiator.com"];
// MAX_IMAGES (5) + MAX_DOCS (3) = MAX_INQUIRY_FILES (8), and the per-file cap
// all come from lib/inquiry-limits.ts — the same numbers the server uses (B17).
const MAX_TOTAL_BYTES = 9.5 * 1024 * 1024;
// Per-attachment request timeout. A hung upload must not leave the visitor
// waiting forever: on timeout the file counts as not uploaded (same notice +
// inquiry_attach_failed event as any other attachment failure).
// Server attachment route may run up to maxDuration 120s; wait a bit longer so
// the browser never reports failure for a file that was actually delivered.
const FILE_TIMEOUT_MS = 125_000;
const DOC_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx";

type Status = "idle" | "sending" | "error" | "toolarge" | "nocontact" | "success";

// Resize/compress an image to a web-friendly JPEG to stay within the size cap.
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1920;
    let { width, height } = bitmap;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function fmtSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// Visible field label (audit B12).
const labelCls = "block jd-meta text-gray-700 mb-1.5";

export function ContactForm({
  t,
  locale,
  countryDict,
  initialCountryCode = null,
  initialPostal = "",
}: {
  t: Dictionary["contact"];
  locale: string;
  // Minimal dict for the shared CountryPicker (search placeholder + "Other").
  countryDict: { countrySearchPlaceholder: string; countryOther: string };
  // Optional pre-selected target country (user-editable). Not used by the
  // contact page today: the target country starts empty (珊 2026-11-30/12-16).
  initialCountryCode?: string | null;
  initialPostal?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  // Server-provided localized text for 429 (rate limit); else the generic error.
  const [errMsg, setErrMsg] = useState("");
  const mailto = useMailtoBuilder();
  // Field ids for the visible labels (audit B12).
  const fid = useId();
  // Assigned salesperson shown to this visitor — sent as `shown_sales` so the
  // inquiry card/email records who the lead actually saw (per-visitor rotation).
  // `mounted` doubles as the hydration gate for the submit button (see below).
  const { sales, mounted } = useAssignedSales();
  // Attachment upload outcome for the success screen: when the text inquiry
  // was captured but one or more files did not reach us, the visitor is told
  // so (with the inquiry id to quote) instead of seeing a plain success.
  const [attachFailed, setAttachFailed] = useState(0);
  // The success screen shows as soon as the text inquiry is captured; while
  // its attachments are still uploading it says so (attachPending), then
  // reports how many of attachTotal did not arrive.
  const [attachPending, setAttachPending] = useState(false);
  const [attachTotal, setAttachTotal] = useState(0);
  const [doneId, setDoneId] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [docs, setDocs] = useState<File[]>([]);
  // Images being compressed: submit stays disabled until they land in state,
  // otherwise a submit during compression silently drops them.
  const [processing, setProcessing] = useState(0);
  // Files dropped because the per-kind limit was hit — named, never silent.
  // Over-limit file names, kept per kind so picking docs doesn't hide an
  // image warning (and vice versa); removing a file of that kind clears it.
  const [rejectedImages, setRejectedImages] = useState<string[]>([]);
  const [rejectedDocs, setRejectedDocs] = useState<string[]>([]);
  const rejected = [...rejectedImages, ...rejectedDocs];
  const [hint, setHint] = useState("");
  // 目标国 / destination country: where the products will be used. OPTIONAL
  // (珊 2026-12-16): may be left empty, the 台账 column then stays empty.
  const [country, setCountry] = useState<Country | null>(
    initialCountryCode
      ? (COUNTRIES.find((c) => c.code === initialCountryCode) ?? null)
      : null,
  );
  // Phone country (calling code), picked from the same searchable list shown as
  // "Name +code" (D1, 珊 2026-12-16). It follows the target country until the
  // visitor picks a phone country themselves; from then on the two fields are
  // fully independent (KZ target → phone +7 → switch phone to China +86 → the
  // target stays Kazakhstan). The 台账 still gets "+86 xxxx" (server fmtPhone).
  const [phoneCountry, setPhoneCountry] = useState<Country | null>(
    initialCountryCode
      ? (COUNTRIES.find((c) => c.code === initialCountryCode) ?? null)
      : null,
  );
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [dialError, setDialError] = useState(false);
  // One submit key per form fill, reused by every retry (F1-P1-06); cleared
  // once the inquiry is captured.
  const submitSession = useRef<SubmitSession | null>(null);

  // Calculator "quote this plan" → /contact?msg=… prefills the message box
  // (uncontrolled textarea; only if still empty; capped length).
  const messageRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const msg = new URLSearchParams(window.location.search).get("msg");
    const el = messageRef.current;
    if (msg && el && !el.value) el.value = msg.slice(0, 500);
  }, []);

  // Target country empty → preselect the phone country from the visitor's IP
  // country (edge geo cookie set by middleware; bots/unknown get none, and a
  // country we don't carry is ignored). The visitor can change it.
  useEffect(() => {
    if (phoneTouched || phoneCountry || country) return;
    // document.cookie can throw in cookie-blocked contexts (F6-P1-07): no
    // preselect then, the visitor picks the country themselves.
    let m: RegExpMatchArray | null = null;
    try {
      m = document.cookie.match(/(?:^|;\s*)jd_cc=([A-Za-z]{2})(?:;|$)/);
    } catch {}
    const ip = m ? countryByIso(m[1]) : null;
    if (ip && dialCodeFor(ip.code)) setPhoneCountry(ip);
    // Mount-only: later changes are driven by the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onCountryChange(c: Country | null) {
    setCountry(c);
    // Default the phone country to the target country — only while the visitor
    // hasn't chosen a phone country themselves.
    if (c && !phoneTouched) {
      setPhoneCountry(c);
      setDialError(false);
    }
  }

  function onPhoneCountryChange(c: Country | null) {
    setPhoneCountry(c);
    setPhoneTouched(true);
    setDialError(false);
  }

  async function onAddImages(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    // The image input is disabled while processing, so `images` is current.
    const room = Math.max(0, MAX_IMAGES - images.length);
    const accepted = picked.slice(0, room);
    setRejectedImages(picked.slice(room).map((f) => f.name));
    if (!accepted.length) return;
    setProcessing((n) => n + accepted.length);
    try {
      const compressed = await Promise.all(accepted.map(compressImage));
      setImages((prev) => [...prev, ...compressed].slice(0, MAX_IMAGES));
    } finally {
      setProcessing((n) => n - accepted.length);
    }
  }

  function onAddDocs(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    const room = Math.max(0, MAX_DOCS - docs.length);
    setRejectedDocs(picked.slice(room).map((f) => f.name));
    setDocs((prev) => [...prev, ...picked.slice(0, room)].slice(0, MAX_DOCS));
  }

  const removeImage = (i: number) => {
    setImages((p) => p.filter((_, idx) => idx !== i));
    setRejectedImages([]);
  };
  const removeDoc = (i: number) => {
    setDocs((p) => p.filter((_, idx) => idx !== i));
    setRejectedDocs([]);
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (processing > 0) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    const form = e.currentTarget;
    const raw = new FormData(form);

    const files = [...images, ...docs];
    const totalBytes = files.reduce((s, f) => s + f.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES || files.some((f) => f.size > MAX_FILE_BYTES)) {
      setStatus("toolarge");
      return;
    }

    const email = ((raw.get("email") as string) || "").trim();
    const phone = ((raw.get("phone") as string) || "").trim();

    // At least one contact channel (email OR phone) is required — email is no
    // longer hard-required on its own.
    if (!email && !phone) {
      setStatus("nocontact");
      return;
    }
    // A phone needs at least 6 digits (same rule as the server).
    if (phone && phoneDigitCount(phone) < MIN_PHONE_DIGITS) {
      setErrMsg(inquiryErrorMessage("invalid_phone", locale));
      setStatus("error");
      return;
    }
    // When a phone is given, its country code is required (so it is dialable).
    const dc = phoneCountry ? dialCodeFor(phoneCountry.code) : "";
    if (phone && !dc) {
      setDialError(true);
      return;
    }

    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const countryLabel = country ? country.en : ""; // canonical English name; "" = not given
    const text = {
      name: (raw.get("name") as string) || "",
      email,
      phone,
      // dial_code is required when phone is present (UI enforces, but guard here).
      dial_code: phone ? dc : "",
      company: (raw.get("company") as string) || "",
      country: countryLabel,
      region: ((raw.get("region") as string) || "").trim(),
      postal_code: ((raw.get("postal_code") as string) || "").trim(),
      message: (raw.get("message") as string) || "",
      page: path,
      locale: path.split("/")[1] || "",
      attachments: [...images, ...docs].map((f) => f.name),
      shown_sales: sales.name,
    };

    setErrMsg("");
    setStatus("sending");

    // inquiry_attempt 埋点: fires on every real submit BEFORE the POST, carrying
    // ONLY country/region (no email/phone — privacy). Lets us measure attempt →
    // capture drop-off separately from the success-only "inquiry" event below.
    try {
      (
        window as unknown as {
          umami?: { track: (n: string, d?: Record<string, unknown>) => void };
        }
      ).umami?.track("inquiry_attempt", {
        country: countryLabel || undefined,
        region: text.region || undefined,
      });
    } catch {}

    // PRIMARY: our server route. Same-origin, so we read the true result —
    // captured is only true when a durable channel (Feishu/email) accepted it.
    submitSession.current = nextAttempt(submitSession.current);
    const r = await postInquiry(INQUIRY_ENDPOINT, text, submitSession.current);
    const j = r.json;
    const httpStatus = r.status;
    const captured = j.ok === true;
    const inquiryId = captured ? j.id || "" : "";
    // Attachment upload credential (F1-P0-03); renewed by every upload reply.
    let uploadToken = captured ? j.uploadToken || "" : "";
    // Server-provided localized text (429 rate limit, 400/422 validation), or
    // our own "timed out — try again" (F1-P1-05).
    setErrMsg(
      r.timedOut ? inquiryErrorMessage("timeout", locale) : !captured && j.message ? j.message : "",
    );
    setHint(captured && j.phoneOnly ? phoneOnlyHint(text.locale) : "");
    if (captured) submitSession.current = null;

    // inquiry_failed 埋点: the POST was sent but the lead was not captured
    // (status 0 = no response at all). Same privacy rule: country only.
    if (!captured) {
      try {
        (
          window as unknown as {
            umami?: { track: (n: string, d?: Record<string, unknown>) => void };
          }
        ).umami?.track("inquiry_failed", {
          status: httpStatus,
          country: countryLabel || undefined,
          form_location: "contact",
        });
      } catch {}
    }

    if (!captured) {
      setStatus("error");
      return;
    }

    // Track a custom "inquiry" event in Umami — now fires ONLY on real capture,
    // so the daily report count reflects genuinely-received leads. Skipped when
    // the server filed it as 运输物流 (track:false) — not a lead.
    if (j.track !== false) {
      try {
        (window as unknown as { umami?: { track: (n: string) => void } }).umami?.track("inquiry");
      } catch {}
      // GA4 key event (success-only, same signal as Umami "inquiry").
      gaEvent("generate_lead", { form_location: "contact_page" });
      try {
        // Mirror the same success-only signal to Yandex Metrica (counter in app/layout.tsx)
        // as a JS-event goal, so Direct campaign CPL uses real captures, not raw submits.
        (window as unknown as { ym?: (id: number, m: string, g: string) => void }).ym?.(110104115, "reachGoal", "inquiry");
      } catch {}
    }

    // The message itself is captured: show success NOW, attachments or not.
    // Files upload afterwards and the success screen reports their outcome.
    const uploadFiles = !!inquiryId && files.length > 0;
    setAttachFailed(inquiryId ? 0 : files.length);
    setAttachTotal(files.length);
    setAttachPending(uploadFiles);
    setDoneId(inquiryId);
    setStatus("success");
    form.reset();
    setImages([]);
    setDocs([]);
    setCountry(null);
    setPhoneCountry(null);
    setPhoneTouched(false);
    setDialError(false);

    // Attachments → Feishu: only once the inquiry is captured and has an id.
    // Sent sequentially, one file per request, each with a timeout. A failed
    // file never undoes the captured inquiry, but it is no longer silent: the
    // success screen tells the visitor how many did not arrive and asks them
    // to email the files.
    let failedFiles = inquiryId ? 0 : files.length;
    let timedOut = 0;
    if (uploadFiles) {
      for (let i = 0; i < files.length; i++) {
        let fileOk = false;
        // One retry, only when the server says its 台账 lookup failed
        // (503 lookup_failed — our outage, not a bad request; F1-P1-08).
        for (let attempt = 1; attempt <= 2 && !fileOk; attempt++) {
          const fd = new FormData();
          fd.append("id", inquiryId);
          if (uploadToken) fd.append("token", uploadToken);
          fd.append("index", String(i + 1));
          fd.append("total", String(files.length));
          fd.append("name", text.name);
          fd.append("email", text.email);
          fd.append("file", files[i], files[i].name);
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), FILE_TIMEOUT_MS);
          let retry = false;
          try {
            const res = await fetch(FILES_ENDPOINT, { method: "POST", body: fd, signal: ctrl.signal });
            const fj = (await res.json()) as { ok?: boolean; error?: string; token?: string };
            // Renewed credential (B09): use it for the next file.
            if (fj.token) uploadToken = fj.token;
            fileOk = res.ok && fj.ok === true;
            retry = fj.error === "lookup_failed";
          } catch {
            if (ctrl.signal.aborted) timedOut++;
          } finally {
            clearTimeout(timer);
          }
          if (!retry) break;
          await new Promise((res) => setTimeout(res, 2000));
        }
        if (!fileOk) failedFiles++;
      }
      setAttachFailed(failedFiles);
      setAttachPending(false);
    }
    if (failedFiles) {
      try {
        (
          window as unknown as {
            umami?: { track: (n: string, d?: Record<string, unknown>) => void };
          }
        ).umami?.track("inquiry_attach_failed", {
          failed: failedFiles,
          total: files.length,
          timed_out: timedOut,
          form_location: "contact",
        });
      } catch {}
    }
  }

  if (status === "success") {
    return (
      <div className="bg-gray-50 p-8 lg:p-12 flex items-center justify-center min-h-[300px]">
        <div className="text-center">
          <p role="status" className="text-[var(--jd-dark)] jd-card">{t.formSuccess}</p>
          {hint && <p className="text-sm text-gray-600 mt-3">{hint}</p>}
          {attachPending && (
            <p role="status" className="text-sm text-gray-600 mt-3">
              {t.formAttachUploading}
            </p>
          )}
          {attachFailed > 0 && (
            <p
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-4 py-3 mt-5 text-left"
            >
              {attachFailed < attachTotal
                ? t.formAttachPartial
                    .replace("{failed}", String(attachFailed))
                    .replace("{total}", String(attachTotal))
                : t.formAttachFailed}{" "}
              {sales.emails.map((em, i) => (
                <span key={em}>
                  {i > 0 && " / "}
                  <a
                    href={`mailto:${em}${doneId ? `?subject=${encodeURIComponent(doneId)}` : ""}`}
                    className="underline font-semibold break-all"
                  >
                    {em}
                  </a>
                </span>
              ))}
              {doneId && <span className="block text-xs text-red-600/80 mt-1">{doneId}</span>}
            </p>
          )}
        </div>
      </div>
    );
  }

  const fileChip = (f: File, onRemove: () => void) => (
    <li
      key={f.name + f.size}
      className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded px-3 py-2 text-sm"
    >
      <span className="truncate text-gray-700">
        {f.name} <span className="text-gray-400">· {fmtSize(f.size)}</span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${t.formRemoveFile}: ${f.name}`}
        className="shrink-0 w-6 h-6 flex items-center justify-center rounded-full text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors text-lg leading-none"
      >
        &times;
      </button>
    </li>
  );

  return (
    // method="post" + a submit button disabled until hydration: a native
    // (pre-JS) submit must never put name/email/phone into the URL. The
    // action is a no-JS safety net (static pages answer POST with a blank
    // 405 on Vercel) that redirects to a localized "contact us directly" page.
    <form method="post" action={`/api/inquiry/nojs?lang=${locale}&from=contact`} onSubmit={onSubmit} className="bg-gray-50 p-8 lg:p-12">
      {/* Whole form locked while sending (inputs, pickers, upload/remove). */}
      <fieldset disabled={status === "sending"} className="contents">
      {/* Persistent visible labels (audit B12): placeholders vanished once
          typing started, so a filled form could not be re-checked. */}
      <div className="grid grid-cols-2 gap-5 mb-5 items-end">
        <div>
          <label htmlFor={`${fid}-name`} className={labelCls}>{t.formName}</label>
          <input id={`${fid}-name`} name="name" required autoComplete="name" className="ym-disable-keys p-3 border border-gray-300 rounded w-full jd-input" />
        </div>
        {/* Email is no longer hard-required on its own — email OR phone suffices
            (validated in onSubmit). */}
        <div>
          <label htmlFor={`${fid}-email`} className={labelCls}>{t.formEmail}</label>
          <input id={`${fid}-email`} name="email" type="email" autoComplete="email" className="ym-disable-keys p-3 border border-gray-300 rounded w-full jd-input" />
        </div>
      </div>

      {/* 目标国 / destination country (optional, searchable) + region (optional) */}
      <div className="grid grid-cols-2 gap-5 mb-5 items-end">
        <div>
          <label htmlFor={`${fid}-country`} className={labelCls}>{countryDict.countrySearchPlaceholder}</label>
          <CountryPicker
            id={`${fid}-country`}
            value={country}
            onChange={onCountryChange}
            locale={locale}
            dict={countryDict}
            showFactor={false}
            className="w-full p-3 border rounded bg-white border-gray-300"
          />
        </div>
        <div>
          <label htmlFor={`${fid}-region`} className={labelCls}>{t.formRegion}</label>
          <input id={`${fid}-region`} name="region" defaultValue="" className="ym-disable-keys p-3 border border-gray-300 rounded w-full h-[50px] jd-input" />
        </div>
      </div>

      {/* Phone: searchable "country +code" picker + number, then company.
          Stacks on mobile (grid-cols-1) so the two phone parts keep usable width. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
        <div>
        <label htmlFor={`${fid}-phone`} className={labelCls}>{t.formPhone}</label>
        <div className="flex gap-2">
          <div className="w-[46%] shrink-0">
            <CountryPicker
              mode="dial"
              ariaLabel={t.formPhoneCountry}
              ariaInvalid={dialError}
              ariaDescribedBy={dialError ? `${fid}-dial-err` : undefined}
              value={phoneCountry}
              onChange={onPhoneCountryChange}
              locale={locale}
              dict={{ ...countryDict, countrySearchPlaceholder: t.formPhoneCountry }}
              showFactor={false}
              className={`w-full p-3 border rounded bg-white text-ellipsis ${dialError ? "border-red-500" : "border-gray-300"}`}
            />
          </div>
          {/* flex-1 min-w-0 so the number input takes the remaining width. */}
          <input id={`${fid}-phone`} name="phone" type="tel" autoComplete="tel-national" className="ym-disable-keys flex-1 min-w-0 p-3 border border-gray-300 rounded jd-input" />
        </div>
        </div>
        <div>
          <label htmlFor={`${fid}-company`} className={labelCls}>{t.formCompany}</label>
          <input id={`${fid}-company`} name="company" autoComplete="organization" className="ym-disable-keys p-3 border border-gray-300 rounded w-full jd-input" />
        </div>
      </div>
      {dialError && <p id={`${fid}-dial-err`} role="alert" className="text-red-600 jd-small -mt-3 mb-4">{t.formDialRequired}</p>}

      {/* Postal / ZIP (optional, IP-prefilled, editable) */}
      <label htmlFor={`${fid}-postal`} className={labelCls}>{t.formPostal}</label>
      <input
        id={`${fid}-postal`}
        name="postal_code"
        autoComplete="postal-code"
        defaultValue={initialPostal}
        className="ym-disable-keys p-3 border border-gray-300 rounded w-full mb-5 jd-input"
      />
      <label htmlFor={`${fid}-message`} className={labelCls}>{t.formMessageLabel}</label>
      <textarea id={`${fid}-message`} ref={messageRef} name="message" placeholder={t.formMessage} rows={5} className="ym-disable-keys w-full p-3 border border-gray-300 rounded mb-5 jd-input" />

      {/* Images */}
      <div className="mb-5">
        <label htmlFor={`${fid}-images`} className="block jd-meta text-gray-500 mb-2">{t.formImage}</label>
        {images.length > 0 && <ul className="space-y-2 mb-2">{images.map((f, i) => fileChip(f, () => removeImage(i)))}</ul>}
        {images.length < MAX_IMAGES && (
          <input
            id={`${fid}-images`}
            type="file"
            accept="image/*"
            multiple
            onChange={onAddImages}
            disabled={processing > 0}
            className="ym-disable-keys block w-full text-sm text-gray-600 file:mr-4 file:py-2.5 file:px-4 file:rounded file:border-0 file:text-sm file:font-bold file:bg-[var(--jd-red)]/10 file:text-[var(--jd-red)] hover:file:bg-[var(--jd-red)]/20 cursor-pointer"
          />
        )}
        {processing > 0 && <p role="status" className="text-sm text-gray-500 mt-2">{t.formImageProcessing}</p>}
      </div>

      {/* Documents */}
      <div className="mb-5">
        <label htmlFor={`${fid}-docs`} className="block jd-meta text-gray-500 mb-2">{t.formDocs}</label>
        {docs.length > 0 && <ul className="space-y-2 mb-2">{docs.map((f, i) => fileChip(f, () => removeDoc(i)))}</ul>}
        {docs.length < MAX_DOCS && (
          <input
            id={`${fid}-docs`}
            type="file"
            accept={DOC_ACCEPT}
            multiple
            onChange={onAddDocs}
            className="ym-disable-keys block w-full text-sm text-gray-600 file:mr-4 file:py-2.5 file:px-4 file:rounded file:border-0 file:text-sm file:font-bold file:bg-[var(--jd-red)]/10 file:text-[var(--jd-red)] hover:file:bg-[var(--jd-red)]/20 cursor-pointer"
          />
        )}
      </div>

      {rejected.length > 0 && (
        <p role="alert" className="jd-small text-red-600 -mt-2 mb-5">
          {t.formAttachLimit.replace("{images}", String(MAX_IMAGES)).replace("{docs}", String(MAX_DOCS))} {rejected.join(", ")}
        </p>
      )}

      <button
        type="submit"
        disabled={!mounted || status === "sending" || processing > 0}
        className="w-full min-h-12 bg-[var(--jd-red)] text-white jd-action rounded hover:bg-orange-700 transition-colors disabled:opacity-60"
      >
        {status === "sending" ? t.formSending : t.formSubmit}
      </button>
      </fieldset>
      <NoJsInquiryHelp mounted={mounted} locale={locale} from="contact" label={t.formNoJsHelp} />
      <PrivacyConsent locale={locale} className="text-center" />
      {status === "error" && (
        <p role="alert" className="text-red-600 jd-small mt-3 text-center">
          {errMsg || t.formError}{" "}
          {FALLBACK_EMAILS.map((em, i) => (
            <span key={em}>
              {i > 0 && " / "}
              <a href={mailto(em)} className="underline font-semibold">
                {em}
              </a>
              <CopyEmailButton email={em} src="contact_form_error" variant="inline" />
            </span>
          ))}
        </p>
      )}
      {status === "toolarge" && <p role="alert" className="text-red-600 jd-small mt-3 text-center">{t.formTooLarge}</p>}
      {status === "nocontact" && <p role="alert" className="text-red-600 jd-small mt-3 text-center">{t.formNoContact}</p>}
    </form>
  );
}
