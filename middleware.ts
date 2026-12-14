import { NextRequest, NextResponse } from "next/server";
import { locales, defaultLocale, type Locale } from "./lib/i18n";
import { antiBot } from "./lib/anti-bot";
import { trustedProxyClientIp } from "./lib/client-ip";

const LOCALE_COOKIE = "NEXT_LOCALE";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

// Per-visitor sales rotation. Each visitor is assigned exactly ONE of the 3
// salespeople (SALES index 0|1|2 in ContactWidget) and sees only that person on
// every page/lang. The index is pinned in a client-readable cookie here so the
// assignment is stable across the whole session and survives navigation.
const SALES_COOKIE = "jd_sales";
const SALES_COUNT = 3;

// Crawler/bot UAs: these are FORCED to index 0 (Lu Nan) so the content a bot
// (and therefore any cache/SEO snapshot) sees is always deterministic — it
// never varies per IP. Case-insensitive substring match. Kept intentionally
// broad; a false positive only pins a human to Lu Nan, which is harmless.
const BOT_UA = [
  "googlebot",
  "bingbot",
  "yandex",
  "baidu",
  "duckduckbot",
  "applebot",
  "facebookexternalhit",
  "twitterbot",
  "slurp",
  "ahrefs",
  "semrush",
  "petalbot",
  "bytespider",
  "gptbot",
  "bot",
  "crawler",
  "spider",
];

function isBotUA(ua: string): boolean {
  const lower = ua.toLowerCase();
  return BOT_UA.some((needle) => lower.includes(needle));
}

// The visitor's real IP: our own Hangzhou proxy's X-JD-Client-IP (only with a
// valid key), then Cloudflare's header, then the standard proxy chain.
// Empty string when nothing is available.
function visitorIp(request: NextRequest): string {
  const proxied = trustedProxyClientIp(request.headers);
  if (proxied) return proxied;
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() ?? "";
}

// Small stable string hash (FNV-1a, 32-bit). Deterministic, no crypto needed —
// we only need an even-ish spread into 0..2, so a fast integer hash is enough.
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0; // unsigned
}

// Resolve the sales index for this request: keep a valid existing cookie
// (stickiness), else force index 0 for bots, else hash the visitor IP mod 3.
function resolveSalesIndex(request: NextRequest): number {
  const existing = request.cookies.get(SALES_COOKIE)?.value;
  if (existing === "0" || existing === "1" || existing === "2") {
    return Number(existing);
  }
  const ua = request.headers.get("user-agent") ?? "";
  if (isBotUA(ua)) return 0;
  const ip = visitorIp(request);
  if (!ip) return 0; // no IP signal -> deterministic default
  return fnv1a(ip) % SALES_COUNT;
}

// Attach the jd_sales cookie to a response (always set, so the whole response
// is deterministic even for bots — path=/, 1-year, Lax, NOT httpOnly so the
// client hook can read it).
// Visitor country (ISO alpha-2) for the prefilled WhatsApp/email greeting
// ("I'm from Kazakhstan"). Edge geo header: Vercel first, Cloudflare fallback.
// Client-readable, refreshed per request; bots/unknown get nothing.
const COUNTRY_COOKIE = "jd_cc";
function setCountryCookie(res: NextResponse, request: NextRequest): void {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBotUA(ua)) return;
  const cc = (
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc) || cc === "XX" || cc === "T1") return;
  if (request.cookies.get(COUNTRY_COOKIE)?.value === cc) return;
  res.cookies.set(COUNTRY_COOKIE, cc, {
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
}

function setSalesCookie(res: NextResponse, index: number): void {
  res.cookies.set(SALES_COOKIE, String(index), {
    maxAge: COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
}

// Visitor country (ISO 3166-1 alpha-2, from Vercel's `x-vercel-ip-country`
// header) -> site locale. Anything not listed falls back to English.
const COUNTRY_LOCALE: Record<string, Locale> = {
  // Chinese
  CN: "zh", HK: "zh", MO: "zh", TW: "zh",
  // Russian-speaking
  RU: "ru", BY: "ru", KZ: "ru", KG: "ru",
  // Mongolian
  MN: "mn",
  // Spanish-speaking
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es",
  EC: "es", GT: "es", CU: "es", BO: "es", DO: "es", HN: "es", PY: "es",
  SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", GQ: "es", PR: "es",
};

function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

// Pick the best locale for a first-time (locale-less) visitor:
// 1) their previously chosen language (cookie), 2) their region by IP,
// 3) English default.
function pickLocale(request: NextRequest): Locale {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return cookieLocale;

  const country = request.headers.get("x-vercel-ip-country")?.toUpperCase();
  if (country && COUNTRY_LOCALE[country]) return COUNTRY_LOCALE[country];

  return defaultLocale;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Legacy Java site (/col.jsp, /pr.jsp, ...) — those pages are gone for good.
  // Answer 410 Gone so Yandex/Google retire them instead of re-crawling: as of
  // 2026-12 Yandex was still fetching /col.jsp and /pr.jsp. They must be handled
  // here because the matcher below skips dotted paths, so they fall through to a
  // root-level 404 that cannot render — the <html>/<body> wrapper lives in
  // app/[lang]/layout.tsx, so rendering throws and the path answers 500 instead.
  // The extra matcher entry at the bottom of this file is what routes them here.
  if (pathname.toLowerCase().endsWith(".jsp")) {
    return new NextResponse("410 Gone", {
      status: 410,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-robots-tag": "noindex",
        "cache-control": "public, max-age=86400",
      },
    });
  }

  // ACME HTTP-01 challenges are forwarded to the Hangzhou server by a
  // beforeFiles rewrite in next.config.ts. Middleware runs before that
  // rewrite; the matcher already skips dotted paths like /.well-known/, and
  // this guard keeps them untouched (no anti-bot, no locale redirect) even if
  // the matcher changes later.
  if (pathname.startsWith("/.well-known/")) {
    return;
  }

  if (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/api/") ||
    pathname === "/tracker.js"
  ) {
    return;
  }

  // Anti-scraping gate: runs only on real page routes (static assets, /api and
  // the tracker are already returned above). Search-engine crawlers are let
  // through untouched inside antiBot(), so SEO is never affected. Returns a
  // 403/429 response to short-circuit, or null to continue to i18n handling.
  const blocked = antiBot(request);
  if (blocked) return blocked;

  // Already on a localed path: remember that locale so geo-detection never
  // overrides a manual language choice on later visits to the root.
  const currentLocale = locales.find(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)
  );
  // Sales-rotation index for this visitor (sticky cookie, bot-safe). Set on
  // every page response below so the client hook always has a value to read.
  const salesIndex = resolveSalesIndex(request);

  if (currentLocale) {
    const res = NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== currentLocale) {
      res.cookies.set(LOCALE_COOKIE, currentLocale, { maxAge: COOKIE_MAX_AGE, path: "/" });
    }
    setSalesCookie(res, salesIndex);
    setCountryCookie(res, request);
    return res;
  }

  // Locale-less path -> redirect to the region/cookie-appropriate locale.
  const locale = pickLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  const res = NextResponse.redirect(request.nextUrl);
  res.cookies.set(LOCALE_COOKIE, locale, { maxAge: COOKIE_MAX_AGE, path: "/" });
  setSalesCookie(res, salesIndex);
  setCountryCookie(res, request);
  return res;
}

export const config = {
  matcher: [
    "/((?!_next|assets|favicon.ico|.*\\..*).*)",
    // Dotted paths are excluded above; this re-admits the retired .jsp URLs
    // so the 410 branch at the top of middleware() can answer them.
    "/(.*\\.jsp)",
  ],
};
