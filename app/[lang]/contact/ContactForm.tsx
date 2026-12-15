"use client";

import { gaEvent } from "@/lib/ga";
import { useState } from "react";
import type { Dictionary } from "@/lib/dictionary";
import { phoneOnlyHint } from "@/lib/phone-only-hint";
import CountryPicker from "@/components/CountryPicker";
import { COUNTRIES, countryName, type Country } from "@/lib/countries";
import { dialCodeFor, countriesForDialCode } from "@/lib/dial-codes";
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
const MAX_IMAGES = 5;
const MAX_DOCS = 3;
const MAX_TOTAL_BYTES = 9.5 * 1024 * 1024;
// Per-file cap (one file per request; must match the server route).
const MAX_FILE_BYTES = 4 * 1024 * 1024;
// Per-attachment request timeout. A hung upload must not leave the visitor
// waiting forever: on timeout the file counts as not uploaded (same notice +
// inquiry_attach_failed event as any other attachment failure).
const FILE_TIMEOUT_MS = 45_000;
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

export function ContactForm({
  t,
  locale,
  countryDict,
  initialCountryCode = null,
  initialDialCode = "",
  initialPostal = "",
}: {
  t: Dictionary["contact"];
  locale: string;
  // Minimal dict for the shared CountryPicker (search placeholder + "Other").
  countryDict: { countrySearchPlaceholder: string; countryOther: string };
  // IP-geo pre-fill from the server (all user-editable).
  initialCountryCode?: string | null;
  initialDialCode?: string;
  initialPostal?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const mailto = useMailtoBuilder();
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
  const [hint, setHint] = useState("");
  const [country, setCountry] = useState<Country | null>(
    initialCountryCode
      ? (COUNTRIES.find((c) => c.code === initialCountryCode) ?? null)
      : null,
  );
  // dial_code is linked to the country but stays independently editable so a
  // visitor on a different line can correct it. "" means unset.
  const [dialCode, setDialCode] = useState<string>(initialDialCode);
  const [countryError, setCountryError] = useState(false);
  const [dialError, setDialError] = useState(false);
  // Reverse dial-code → country candidates. When the user types a dial code that
  // several countries share (+7 RU/KZ, +1 US/CA, +44, …) we DON'T hard-lock to
  // one — we surface the candidates here for the user to pick. [] = no chooser.
  const [dialCandidates, setDialCandidates] = useState<Country[]>([]);

  function onCountryChange(c: Country | null) {
    setCountry(c);
    setCountryError(false);
    // Picking a country is the authoritative signal: clear any pending reverse
    // dial-code chooser so the two flows never fight each other.
    setDialCandidates([]);
    if (c) {
      // Auto-fill the dial code from the chosen country (overwrites — selecting
      // a country is an explicit signal).
      const dc = dialCodeFor(c.code);
      if (dc) {
        setDialCode(dc);
        setDialError(false);
      }
    } else {
      // Country cleared (the picker's editQuery→onChange(null) path, or an
      // explicit clear): also clear the dial code so we never leave an orphan
      // +code behind with no country (店小二 2026-12-01).
      setDialCode("");
      setDialError(false);
    }
  }

  // A reverse-lookup candidate pill was clicked: set the country and its
  // canonical dial code (the normal forward flow), but KEEP the candidate row
  // visible so the user can still switch to the other shared-code country — it
  // is a chooser, not a hard lock (店小二 2026-12-01).
  function onPickCandidate(c: Country) {
    setCountry(c);
    setCountryError(false);
    const dc = dialCodeFor(c.code);
    if (dc) {
      setDialCode(dc);
      setDialError(false);
    }
    // Intentionally does NOT clear dialCandidates — the pill row stays so the
    // choice remains switchable.
  }

  // Forward: the user edits the dial-code box directly. We run the REVERSE
  // lookup so entering a code auto-selects its country (380 → Ukraine). For a
  // code shared by several countries we present the candidates to choose from
  // instead of hard-locking one — and we never overwrite an already-correct
  // country selection (so the forward country→code flow isn't disturbed).
  function onDialCodeChange(raw: string) {
    const digits = raw.replace(/[^\d]/g, "");
    setDialCode(digits);
    setDialError(false);

    const candidates = COUNTRIES.filter((c) =>
      countriesForDialCode(digits).includes(c.code),
    );
    if (digits && candidates.length === 1) {
      // Unambiguous → auto-select, unless already selected.
      setDialCandidates([]);
      if (country?.code !== candidates[0].code) {
        setCountry(candidates[0]);
        setCountryError(false);
      }
    } else if (digits && candidates.length > 1) {
      // Ambiguous → offer the choice; don't change the selection yet unless the
      // current selection is no longer one of the candidates.
      setDialCandidates(candidates);
      if (country && !candidates.some((c) => c.code === country.code)) {
        setCountry(null);
      }
    } else {
      // Unknown / empty code → no chooser; leave the country as the user left it.
      setDialCandidates([]);
    }
  }

  async function onAddImages(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    const compressed = await Promise.all(picked.map(compressImage));
    setImages((prev) => [...prev, ...compressed].slice(0, MAX_IMAGES));
  }

  function onAddDocs(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    setDocs((prev) => [...prev, ...picked].slice(0, MAX_DOCS));
  }

  const removeImage = (i: number) => setImages((p) => p.filter((_, idx) => idx !== i));
  const removeDoc = (i: number) => setDocs((p) => p.filter((_, idx) => idx !== i));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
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

    // Country is required.
    if (!country) {
      setCountryError(true);
      return;
    }
    // At least one contact channel (email OR phone) is required — email is no
    // longer hard-required on its own.
    if (!email && !phone) {
      setStatus("nocontact");
      return;
    }
    // When a phone is given, the dial code is required (so the number is dialable).
    const dc = dialCode.replace(/[^\d]/g, "");
    if (phone && !dc) {
      setDialError(true);
      return;
    }

    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const countryLabel = country.en; // store the canonical English name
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
        country: countryLabel,
        region: text.region || undefined,
      });
    } catch {}

    // PRIMARY: our server route. Same-origin, so we read the true result —
    // captured is only true when a durable channel (Feishu/email) accepted it.
    let captured = false;
    let inquiryId = "";
    let httpStatus = 0;
    try {
      const res = await fetch(INQUIRY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(text),
      });
      httpStatus = res.status;
      const j = (await res.json()) as { ok?: boolean; id?: string; phoneOnly?: boolean };
      captured = res.ok && j.ok === true;
      inquiryId = j.id || "";
      setHint(captured && j.phoneOnly ? phoneOnlyHint(text.locale) : "");
    } catch {
      captured = false;
    }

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
          country: countryLabel,
          form_location: "contact",
        });
      } catch {}
    }

    if (!captured) {
      setStatus("error");
      return;
    }

    // Track a custom "inquiry" event in Umami — now fires ONLY on real capture,
    // so the daily report count reflects genuinely-received leads.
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
    setDialCode("");
    setDialError(false);
    setCountryError(false);

    // Attachments → Feishu: only once the inquiry is captured and has an id.
    // Sent sequentially, one file per request, each with a timeout. A failed
    // file never undoes the captured inquiry, but it is no longer silent: the
    // success screen tells the visitor how many did not arrive and asks them
    // to email the files.
    let failedFiles = inquiryId ? 0 : files.length;
    let timedOut = 0;
    if (uploadFiles) {
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append("id", inquiryId);
        fd.append("index", String(i + 1));
        fd.append("total", String(files.length));
        fd.append("name", text.name);
        fd.append("email", text.email);
        fd.append("file", files[i], files[i].name);
        let fileOk = false;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), FILE_TIMEOUT_MS);
        try {
          const r = await fetch(FILES_ENDPOINT, { method: "POST", body: fd, signal: ctrl.signal });
          fileOk = r.ok && ((await r.json()) as { ok?: boolean }).ok === true;
        } catch {
          if (ctrl.signal.aborted) timedOut++;
        } finally {
          clearTimeout(timer);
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
          <p className="text-lg font-semibold text-[var(--jd-dark)]">{t.formSuccess}</p>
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
        aria-label="Remove"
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
      <div className="grid grid-cols-2 gap-5 mb-5">
        <input name="name" placeholder={t.formName} required className="p-3 border border-gray-300 rounded w-full" />
        {/* Email is no longer hard-required on its own — email OR phone suffices
            (validated in onSubmit). */}
        <input name="email" type="email" placeholder={t.formEmail} className="p-3 border border-gray-300 rounded w-full" />
      </div>

      {/* Country (required, searchable, IP-preselected, editable) + region (optional) */}
      <div className="grid grid-cols-2 gap-5 mb-1">
        <div>
          <CountryPicker
            value={country}
            onChange={onCountryChange}
            locale={locale}
            dict={countryDict}
            showFactor={false}
            className={`w-full p-3 border rounded bg-white ${countryError ? "border-red-500" : "border-gray-300"}`}
          />
        </div>
        <input name="region" placeholder={t.formRegion} defaultValue="" className="p-3 border border-gray-300 rounded w-full h-[50px]" />
      </div>
      {countryError && <p className="text-red-600 text-xs mb-3">{t.formCountryRequired}</p>}
      <div className={countryError ? "" : "mb-5"} />

      {/* Phone with linked dial code (dial code required when phone filled) + company.
          Stacks on mobile (grid-cols-1) so the phone field keeps full width beside
          the 86px dial-code box — at 2 columns on a narrow phone the input was too
          narrow and clipped the "Phone / WhatsApp" placeholder. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
        <div className="flex gap-2">
          <div className={`flex items-center rounded border bg-white px-2 w-[86px] shrink-0 ${dialError ? "border-red-500" : "border-gray-300"}`}>
            <span className="text-gray-500">+</span>
            <input
              name="dial_code"
              inputMode="numeric"
              value={dialCode}
              onChange={(e) => onDialCodeChange(e.target.value)}
              placeholder={t.formDialCode}
              aria-label={t.formDialCode}
              className="w-full p-2 bg-transparent outline-none"
            />
          </div>
          {/* flex-1 min-w-0 so the input fills the space beside the dial-code
              box and the placeholder ("Phone / WhatsApp", long in RU/MN) isn't
              clipped — a fixed/w-full width truncated it on narrow viewports. */}
          <input name="phone" placeholder={t.formPhone} className="flex-1 min-w-0 p-3 border border-gray-300 rounded" />
        </div>
        <input name="company" placeholder={t.formCompany} className="p-3 border border-gray-300 rounded w-full" />
      </div>
      {dialError && <p className="text-red-600 text-xs -mt-3 mb-4">{t.formDialRequired}</p>}

      {/* Reverse dial-code chooser: a code shared by several countries (+7, +1,
          +44, …) is ambiguous, so instead of guessing we let the user pick.
          Selecting here runs the normal country flow (sets the country and its
          canonical dial code). */}
      {dialCandidates.length > 1 && (
        <div className="-mt-3 mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500">+{dialCode}:</span>
          {dialCandidates.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => onPickCandidate(c)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                country?.code === c.code
                  ? "border-[var(--jd-red)] bg-[var(--jd-red)]/10 text-[var(--jd-red)] font-semibold"
                  : "border-gray-300 text-gray-700 hover:border-gray-500"
              }`}
            >
              {countryName(c, locale)}
            </button>
          ))}
        </div>
      )}

      {/* Postal / ZIP (optional, IP-prefilled, editable) */}
      <input
        name="postal_code"
        placeholder={t.formPostal}
        defaultValue={initialPostal}
        className="p-3 border border-gray-300 rounded w-full mb-5"
      />
      <textarea name="message" placeholder={t.formMessage} rows={5} className="w-full p-3 border border-gray-300 rounded mb-5" />

      {/* Images */}
      <div className="mb-5">
        <span className="block text-sm text-gray-500 mb-2">{t.formImage}</span>
        {images.length > 0 && <ul className="space-y-2 mb-2">{images.map((f, i) => fileChip(f, () => removeImage(i)))}</ul>}
        {images.length < MAX_IMAGES && (
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={onAddImages}
            className="block w-full text-sm text-gray-600 file:mr-4 file:py-2.5 file:px-4 file:rounded file:border-0 file:text-sm file:font-bold file:bg-[var(--jd-red)]/10 file:text-[var(--jd-red)] hover:file:bg-[var(--jd-red)]/20 cursor-pointer"
          />
        )}
      </div>

      {/* Documents */}
      <div className="mb-5">
        <span className="block text-sm text-gray-500 mb-2">{t.formDocs}</span>
        {docs.length > 0 && <ul className="space-y-2 mb-2">{docs.map((f, i) => fileChip(f, () => removeDoc(i)))}</ul>}
        {docs.length < MAX_DOCS && (
          <input
            type="file"
            accept={DOC_ACCEPT}
            multiple
            onChange={onAddDocs}
            className="block w-full text-sm text-gray-600 file:mr-4 file:py-2.5 file:px-4 file:rounded file:border-0 file:text-sm file:font-bold file:bg-[var(--jd-red)]/10 file:text-[var(--jd-red)] hover:file:bg-[var(--jd-red)]/20 cursor-pointer"
          />
        )}
      </div>

      <button
        type="submit"
        disabled={!mounted || status === "sending"}
        className="w-full h-12 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors disabled:opacity-60"
      >
        {status === "sending" ? t.formSending : t.formSubmit}
      </button>
      <NoJsInquiryHelp mounted={mounted} locale={locale} from="contact" label={t.formNoJsHelp} />
      {status === "error" && (
        <p className="text-red-600 text-sm mt-3 text-center">
          {t.formError}{" "}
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
      {status === "toolarge" && <p className="text-red-600 text-sm mt-3 text-center">{t.formTooLarge}</p>}
      {status === "nocontact" && <p className="text-red-600 text-sm mt-3 text-center">{t.formNoContact}</p>}
    </form>
  );
}
