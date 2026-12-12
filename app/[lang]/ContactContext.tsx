"use client";

import { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import { BASE_URL } from "@/lib/constants";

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

export type ContactContextValue = {
  greeting: { product: string; generic: string };
  copy: string;
  copied: string;
  productNames: Record<string, string>;
};

const Ctx = createContext<ContactContextValue | null>(null);

export function ContactProvider({
  value,
  children,
}: {
  value: ContactContextValue;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const PRODUCT_PATH = /^\/[a-z]{2}\/products\/([^/?#]+)\/?$/;

export function buildWaText(ctx: ContactContextValue, pathname: string): string {
  const url = `${BASE_URL}${pathname === "/" ? "" : pathname}`;
  const m = pathname.match(PRODUCT_PATH);
  const product = m ? ctx.productNames[decodeURIComponent(m[1])] : undefined;
  const tpl = product ? ctx.greeting.product : ctx.greeting.generic;
  return tpl.replace("{product}", product ?? "").replace("{url}", url);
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

// Fire a custom Umami event (safe no-op if the tracker hasn't loaded).
function track(event: string, data?: Record<string, string>) {
  try {
    (
      window as unknown as {
        umami?: { track: (n: string, d?: Record<string, string>) => void };
      }
    ).umami?.track(event, data);
  } catch {}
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
