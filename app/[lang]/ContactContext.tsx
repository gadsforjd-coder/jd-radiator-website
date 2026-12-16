"use client";

import { gaEvent } from "@/lib/ga";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SALES } from "./sales";
import { usePathname } from "next/navigation";
import { BASE_URL } from "@/lib/constants";
import { safeDecodeURIComponent } from "@/lib/safe-url";

// Shared, locale-aware contact helpers for client islands:
//   - useWaHref(number): wa.me link with a PREFILLED first message in the
//     page's locale (product name when on a product page + the page URL), so a
//     visitor who taps WhatsApp lands in a chat that already says who they are
//     and what they looked at — they only have to press Send.
//   - <CopyEmailButton>: small localized "Copy"/"Copied" button next to a
//     displayed email address.
//
// The provider is mounted once in app/[lang]/layout.tsx with the locale's
// greeting templates, copy strings and a slug -> localized product-name map
// (built server-side from lib/products, so the big product table never ships
// to the client). The page URL is derived from usePathname() + the canonical
// BASE_URL, so the text is identical on the server and the client (no
// hydration mismatch) and never carries query strings (utm/gclid/yclid).

export type WaModalStrings = {
  title: string;
  scan: string;
  scanHint: string;
  openApp: string;
  openWeb: string;
  appHint: string;
  direct: string;
  number: string;
  email: string;
  message: string;
  copyMsg: string;
  close: string;
  qrFailed: string;
  qrRetry: string;
  qrLoading: string;
};

export type ContactContextValue = {
  locale: string;
  greeting: { product: string; generic: string; from: string; mailSubject: string };
  copy: string;
  copied: string;
  productNames: Record<string, string>;
  waModal: WaModalStrings;
};

// Provider value + the visitor's country (ISO alpha-2, "" until known). The
// country comes from the jd_cc cookie that middleware sets from the edge geo
// header; it is read AFTER mount so SSR and the first client render are
// identical (no hydration mismatch) — links simply gain the country a tick later.
type Full = ContactContextValue & { country: string };
const Ctx = createContext<Full | null>(null);

const COUNTRY_COOKIE = "jd_cc";

function readCountryCookie(): string {
  try {
    const m = document.cookie.match(/(?:^|;\s*)jd_cc=([A-Za-z]{2})(?:;|$)/);
    return m ? m[1].toUpperCase() : "";
  } catch {
    return "";
  }
}

export function ContactProvider({
  value,
  children,
}: {
  value: ContactContextValue;
  children: React.ReactNode;
}) {
  const [country, setCountry] = useState("");
  useEffect(() => {
    setCountry(readCountryCookie());
  }, []);
  const full = useMemo(() => ({ ...value, country }), [value, country]);
  return (
    <Ctx.Provider value={full}>
      {children}
      <WaDesktopModal />
    </Ctx.Provider>
  );
}

// Localized country name ("Kazakhstan" / "Казахстан" / "哈萨克斯坦"), falling
// back to English, then to "" (= sentence without the country).
// Some engines ship without Mongolian ICU data and fall back to English, so
// the markets that matter on /mn are spelled out by hand.
const MN_NAMES: Record<string, string> = {
  MN: "Монгол", CN: "Хятад", RU: "Орос", KZ: "Казахстан", KG: "Киргиз",
  UZ: "Узбекистан", BY: "Беларусь", TJ: "Тажикистан", KR: "Солонгос",
  JP: "Япон", US: "Америк", DE: "Герман", PL: "Польш", TR: "Турк",
};

function countryName(code: string, locale: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  if (locale === "mn" && MN_NAMES[code]) return MN_NAMES[code];
  for (const loc of [locale, "en"]) {
    try {
      const n = new Intl.DisplayNames([loc], { type: "region" }).of(code);
      if (n && n !== code) return n;
    } catch {}
  }
  return "";
}

// Countries we never name (unknown/anonymous geo codes), and China on the
// Chinese pages (a domestic visitor writing "我来自中国" reads oddly).
const NO_COUNTRY = new Set(["XX", "T1", "EU", "AP", "ZZ"]);

const PRODUCT_PATH = /^\/[a-z]{2}\/products\/([^/?#]+)\/?$/;

function fromPhrase(ctx: Full): string {
  const c = ctx.country;
  if (!c || NO_COUNTRY.has(c) || (c === "CN" && ctx.locale === "zh")) return "";
  const name = countryName(c, ctx.locale);
  return name ? ctx.greeting.from.replace("{country}", name) : "";
}

export function buildWaText(ctx: Full, pathname: string): string {
  const url = `${BASE_URL}${pathname === "/" ? "" : pathname}`;
  const m = pathname.match(PRODUCT_PATH);
  // Malformed "%" sequences in the path must not throw (audit F5-P1-03):
  // an undecodable slug simply gets the generic greeting.
  const slug = m ? safeDecodeURIComponent(m[1]) : null;
  const product = slug ? ctx.productNames[slug] : undefined;
  const tpl = product ? ctx.greeting.product : ctx.greeting.generic;
  return tpl
    .replace("{from}", fromPhrase(ctx))
    .replace("{product}", product ?? "")
    .replace("{url}", url);
}

// encodeURIComponent + the RFC 3986 sub-delims it leaves alone (!'()*), so a
// ")" right after the URL can't be mistaken for the end of the link anywhere.
function encodeWaText(text: string): string {
  return encodeURIComponent(text).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

// wa.me link for `number` (digits only, incl. country code) with the prefilled
// greeting. Falls back to the bare link if used outside the provider.
export function useWaHref(number: string): string {
  const ctx = useContext(Ctx);
  const pathname = usePathname() || "/";
  const base = `https://wa.me/${number}`;
  if (!ctx) return base;
  return `${base}?text=${encodeWaText(buildWaText(ctx, pathname))}`;
}

// Builder for mailto: links carrying the same prefilled greeting (page locale,
// visitor country, product + page URL) as the body and a localized subject.
// Returns a function so it can be used inside .map() over several addresses.
export function useMailtoBuilder(): (email: string) => string {
  const ctx = useContext(Ctx);
  const pathname = usePathname() || "/";
  return useCallback(
    (email: string) => {
      if (!ctx) return `mailto:${email}`;
      const name = ctx.country && !NO_COUNTRY.has(ctx.country) && !(ctx.country === "CN" && ctx.locale === "zh")
        ? countryName(ctx.country, ctx.locale)
        : "";
      const subject = name ? `${ctx.greeting.mailSubject} (${name})` : ctx.greeting.mailSubject;
      return `mailto:${email}?subject=${encodeWaText(subject)}&body=${encodeWaText(buildWaText(ctx, pathname))}`;
    },
    [ctx, pathname]
  );
}

// Fire a custom Umami event (safe no-op if the tracker hasn't loaded).
function track(event: string, data?: Record<string, string>) {
  try {
    (
      window as unknown as {
        umami?: { track: (n: string, d?: Record<string, string>) => void };
      }
    ).umami?.track(event, data);
  } catch {}
  gaEvent(event, data);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/contexts without the async clipboard API
    // (older WebViews, non-secure contexts).
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// Default look matches the widget's WeChat "Copy" button; `className`
// REPLACES it (no Tailwind class conflicts) for other backgrounds.
const DEFAULT_CLS =
  "shrink-0 rounded-md border border-[#F1E7DC] bg-white px-2 py-0.5 text-[11px] font-bold text-[var(--jd-orange)] hover:bg-[#FFF3E6] transition-colors";

// Inline variant for emails inside running text (error lines, contact lists).
const INLINE_CLS =
  "ml-1.5 align-middle rounded-md border border-[#F1E7DC] bg-white px-1.5 py-0 text-[11px] font-bold text-[var(--jd-orange)] no-underline hover:bg-[#FFF3E6] transition-colors";

// Generic localized "Copy"/"Copied" button (phone numbers, WhatsApp numbers,
// prefilled message). Fires `event` in Umami with optional who/src.
export function CopyButton({
  text,
  event,
  who,
  src,
  className,
  variant,
  label,
}: {
  text: string;
  event: string;
  who?: string;
  src?: string;
  className?: string;
  variant?: "inline";
  label?: string;
}) {
  const ctx = useContext(Ctx);
  const [done, setDone] = useState(false);
  const onClick = async () => {
    if (!(await copyText(text))) return;
    const data: Record<string, string> = {};
    if (who) data.who = who;
    if (src) data.src = src;
    track(event, data);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };
  const base = label ?? ctx?.copy ?? "Copy";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${base} ${text}`}
      className={className ?? (variant === "inline" ? INLINE_CLS : DEFAULT_CLS)}
    >
      <span aria-live="polite">{done ? ctx?.copied ?? "Copied" : base}</span>
    </button>
  );
}

export function CopyEmailButton({
  email,
  who,
  src,
  className,
  variant,
}: {
  email: string;
  who?: string;
  src?: string;
  className?: string;
  // "inline" = for emails inside running text (server pages can pass this;
  // they can't import class constants from a client module).
  variant?: "inline";
}) {
  const ctx = useContext(Ctx);
  const [done, setDone] = useState(false);
  const onClick = async () => {
    if (!(await copyText(email))) return;
    const data: Record<string, string> = {};
    if (who) data.who = who;
    if (src) data.src = src;
    track("email_copy", data);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };
  const label = done ? ctx?.copied ?? "Copied" : ctx?.copy ?? "Copy";
  return (
    <button
      type="button"
      onClick={onClick}
      data-copy-email={email}
      aria-label={`${ctx?.copy ?? "Copy"} ${email}`}
      className={className ?? (variant === "inline" ? INLINE_CLS : DEFAULT_CLS)}
    >
      <span aria-live="polite">{label}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Desktop WhatsApp popup.
//
// On a computer, wa.me lands on api.whatsapp.com ("Open app" / "Continue to
// WhatsApp Web"), and a visitor without WhatsApp Desktop or a signed-in Web
// session gets stuck on a login page (珊 2026-12-12 screenshot). So on desktop
// (fine pointer + hover, non-mobile UA) ANY wa.me link click is intercepted
// site-wide and opens this popup instead:
//   - QR code of the very same prefilled wa.me link -> phone camera -> chat
//     opens on the phone with the message ready, just press Send;
//   - "Open WhatsApp on this computer" (whatsapp:// deep link -> desktop app)
//     and "Use WhatsApp Web" (web.whatsapp.com/send, prefilled);
//   - number / email / message with Copy buttons.
// Phones and tablets keep the direct wa.me link (opens the app). The original
// anchors keep their data-umami-event (wa_click etc.), which Umami still
// records on the click; the popup adds wa_qr_shown / wa_desktop_app /
// wa_desktop_web so the desktop path can be measured separately
// (wa_qr_shown only once the QR has actually painted; wa_qr_failed with
// reason=timeout|error when it could not be generated).

function isDesktop(): boolean {
  try {
    if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(navigator.userAgent)) return false;
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  } catch {
    return false;
  }
}

function formatWa(digits: string): string {
  // Chinese mobiles: +86 177 4225 2991
  if (/^86\d{11}$/.test(digits)) {
    return `+86 ${digits.slice(2, 5)} ${digits.slice(5, 9)} ${digits.slice(9)}`;
  }
  return `+${digits}`;
}

const QR_TIMEOUT_MS = 8000;

type ModalState = { number: string; text: string; href: string; who?: string; src?: string };

function WaDesktopModal() {
  const ctx = useContext(Ctx);
  const [st, setSt] = useState<ModalState | null>(null);
  const [qr, setQr] = useState<string>("");
  // QR generation status; `attempt` bumps on "Retry" to re-run the effect.
  const [qrStatus, setQrStatus] = useState<"loading" | "ok" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  // wa_qr_shown fires once per popup, only after the QR image has painted.
  const shownRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="https://wa.me/"]') as HTMLAnchorElement | null;
      if (!a || !isDesktop()) return;
      let url: URL;
      try {
        url = new URL(a.href);
      } catch {
        return;
      }
      const number = url.pathname.replace(/\D/g, "");
      if (!number) return;
      e.preventDefault();
      const who = a.getAttribute("data-umami-event-who") ?? undefined;
      const src = a.getAttribute("data-umami-event-src") ?? undefined;
      setQr("");
      setQrStatus("loading");
      shownRef.current = false;
      setSt({ number, text: url.searchParams.get("text") ?? "", href: a.href, who, src });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Render the QR lazily (the qrcode lib is only fetched on desktop, on click).
  // A chunk-load error or a hang past QR_TIMEOUT_MS shows a retry instead of
  // an endless spinner; the other buttons in the popup work regardless.
  useEffect(() => {
    if (!st) return;
    let alive = true;
    const fail = (reason: string) => {
      if (!alive) return;
      alive = false;
      setQrStatus("failed");
      const data: Record<string, string> = { reason };
      if (st.who) data.who = st.who;
      if (st.src) data.src = st.src;
      track("wa_qr_failed", data);
    };
    const timer = window.setTimeout(() => fail("timeout"), QR_TIMEOUT_MS);
    import("qrcode")
      .then((QR) => QR.toDataURL(st.href, { margin: 1, width: 440, errorCorrectionLevel: "L" }))
      .then((url) => {
        if (!alive) return;
        window.clearTimeout(timer);
        setQr(url);
        setQrStatus("ok");
      })
      .catch(() => {
        window.clearTimeout(timer);
        fail("error");
      });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [st, attempt]);

  useEffect(() => {
    if (!st) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSt(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [st]);

  if (!st || !ctx) return null;
  const t = ctx.waModal;
  const sales = SALES.find((s) => s.wa === st.number);
  const email = sales?.emails[0];
  const enc = encodeURIComponent(st.text);
  const appHref = `whatsapp://send?phone=${st.number}${st.text ? `&text=${enc}` : ""}`;
  const webHref = `https://web.whatsapp.com/send?phone=${st.number}${st.text ? `&text=${enc}` : ""}`;
  const ev = (name: string, extra?: Record<string, string>) => {
    const data: Record<string, string> = { ...extra };
    if (st.who) data.who = st.who;
    if (st.src) data.src = st.src;
    track(name, data);
  };
  const rowCls = "flex items-center gap-2 py-1.5 text-[13px] text-[var(--jd-dark)]";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSt(null);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        className="relative w-[420px] max-w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 rounded-t-2xl bg-[#25D366] px-5 py-3.5 text-white">
          <h3 className="text-base font-bold">{t.title}</h3>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setSt(null)}
            aria-label={t.close}
            className="px-1 text-2xl leading-none hover:opacity-70"
          >
            &times;
          </button>
        </div>

        <div className="p-5">
          <p className="text-center text-sm font-bold text-[var(--jd-dark)]">{t.scan}</p>
          <div className="mx-auto mt-3 grid h-[190px] w-[190px] place-items-center rounded-lg border border-[#E5E7EB] bg-white">
            {qrStatus === "ok" && qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt="WhatsApp QR"
                width={180}
                height={180}
                className="h-[180px] w-[180px]"
                onLoad={() => {
                  if (shownRef.current) return;
                  shownRef.current = true;
                  ev("wa_qr_shown");
                }}
                onError={() => {
                  setQrStatus("failed");
                  ev("wa_qr_failed", { reason: "error" });
                }}
              />
            ) : qrStatus === "failed" ? (
              <div role="alert" className="flex flex-col items-center gap-2 px-3 text-center">
                <p className="text-xs text-[var(--jd-muted)]">{t.qrFailed}</p>
                <button
                  type="button"
                  onClick={() => {
                    setQr("");
                    setQrStatus("loading");
                    setAttempt((n) => n + 1);
                  }}
                  className="rounded-lg border border-[#25D366] px-3 py-1.5 text-[13px] font-bold text-[#128C7E] transition-colors hover:bg-[#F0FFF5]"
                >
                  {t.qrRetry}
                </button>
              </div>
            ) : (
              <span
                role="status"
                aria-label={t.qrLoading}
                className="h-6 w-6 animate-spin rounded-full border-2 border-[#25D366] border-t-transparent"
              />
            )}
          </div>
          <p className="mt-3 text-center text-xs text-[var(--jd-muted)]">{t.scanHint}</p>

          <a
            href={appHref}
            onClick={() => ev("wa_desktop_app")}
            className="mt-4 flex items-center justify-center rounded-lg bg-[#25D366] px-3 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#1ebe5d]"
          >
            {t.openApp}
          </a>
          <a
            href={webHref}
            target="_blank"
            rel="noopener"
            onClick={() => ev("wa_desktop_web")}
            className="mt-2 flex items-center justify-center rounded-lg border border-[#25D366] px-3 py-2 text-[13px] font-bold text-[#128C7E] transition-colors hover:bg-[#F0FFF5]"
          >
            {t.openWeb}
          </a>
          <p className="mt-1.5 text-center text-[11px] text-[var(--jd-muted)]">{t.appHint}</p>

          <div className="mt-4 border-t border-[#F1E7DC] pt-3">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--jd-muted)]">{t.direct}</p>
            <div className={rowCls}>
              <span className="w-20 shrink-0 text-[var(--jd-muted)]">{t.number}</span>
              <span className="min-w-0 flex-1 select-all font-medium">{formatWa(st.number)}</span>
              <CopyButton text={`+${st.number}`} event="wa_number_copy" who={st.who} src="wa_modal" />
            </div>
            {email && (
              <div className={rowCls}>
                <span className="w-20 shrink-0 text-[var(--jd-muted)]">{t.email}</span>
                <span className="min-w-0 flex-1 select-all break-all font-medium">{email}</span>
                <CopyButton text={email} event="email_copy" who={st.who} src="wa_modal" />
              </div>
            )}
            {st.text && (
              <div className={`${rowCls} items-start`}>
                <span className="w-20 shrink-0 text-[var(--jd-muted)]">{t.message}</span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-line break-words text-[12px] text-[var(--jd-dark)]/80">{st.text}</p>
                  <CopyButton text={st.text} event="wa_message_copy" who={st.who} src="wa_modal" label={t.copyMsg} className="mt-1.5 rounded-md border border-[#F1E7DC] bg-white px-2 py-0.5 text-[11px] font-bold text-[var(--jd-orange)] hover:bg-[#FFF3E6] transition-colors" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
