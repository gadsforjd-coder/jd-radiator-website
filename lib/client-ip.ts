// Real visitor IP resolution, shared by middleware (sales rotation),
// lib/anti-bot.ts + lib/rate-limit.ts (rate limits) and app/api/send (Umami).
//
// Mainland-China traffic is routed through our own nginx reverse proxy in
// Hangzhou, so Vercel sees the proxy's IP in x-forwarded-for. The proxy passes
// the visitor's IP in X-JD-Client-IP plus a shared secret in X-JD-Proxy-Key.
// X-JD-Client-IP is trusted ONLY when the key matches env JD_PROXY_KEY;
// anyone else can set the header, so without the key it is ignored.

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-fA-F:.]{2,45}$/;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Visitor IP forwarded by our own proxy, or null if absent/untrusted. */
export function trustedProxyClientIp(headers: Headers): string | null {
  const expected = process.env.JD_PROXY_KEY;
  if (!expected) return null;
  const key = headers.get("x-jd-proxy-key");
  if (!key || !safeEqual(key, expected)) return null;
  return validIp(headers.get("x-jd-client-ip")) || null;
}

function validIp(raw: string | null | undefined): string {
  const ip = (raw ?? "").trim();
  if (!ip || ip.length > 45) return "";
  if (IPV4.test(ip)) return ip.split(".").every((o) => Number(o) <= 255) ? ip : "";
  return ip.includes(":") && IPV6.test(ip) ? ip : "";
}

// Audit F2-P1-04. On Vercel, x-real-ip / x-vercel-forwarded-for /
// x-forwarded-for are all written by Vercel's edge and any client-supplied
// value is overwritten, so they are the client's address. We read the
// single-value headers first and only then the first x-forwarded-for entry,
// and every candidate must parse as an IP — a junk value is skipped instead
// of becoming a rate-limit key. Off Vercel (local `next start`) these headers
// may be absent or client-controlled; that is a dev setup, not production.
function vercelClientIp(headers: Headers): string {
  return (
    validIp(headers.get("x-real-ip")) ||
    validIp(headers.get("x-vercel-forwarded-for")?.split(",")[0]) ||
    validIp(headers.get("x-forwarded-for")?.split(",")[0]) ||
    ""
  );
}

/**
 * The visitor's IP for rate limiting / sales rotation / analytics:
 * our Hangzhou proxy's key-verified X-JD-Client-IP first, then Vercel's
 * headers. Returns "" when nothing trustworthy is available — callers decide
 * what to do (no shared "unknown" bucket that could lock everyone out).
 */
export function clientIp(headers: Headers): string {
  return trustedProxyClientIp(headers) || vercelClientIp(headers);
}
