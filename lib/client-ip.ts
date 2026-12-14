// Real visitor IP resolution, shared by middleware (sales rotation),
// lib/anti-bot.ts (rate limit) and app/api/send (Umami).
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
  const ip = headers.get("x-jd-client-ip")?.trim();
  if (!ip || !(IPV4.test(ip) || (ip.includes(":") && IPV6.test(ip)))) return null;
  return ip;
}

/** First hop of the standard proxy chain (Vercel sets x-forwarded-for). */
export function forwardedIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return headers.get("x-real-ip")?.trim() ?? "";
}
