import { clientIp as resolveClientIp } from "@/lib/client-ip";
import { readBodyLimited, resolveUmamiHost } from "@/lib/umami-proxy";
// Umami collector behind an ephemeral Cloudflare quick-tunnel. The trycloudflare
// URL rotates every time cloudflared restarts, so it is kept in source (not a
// Vercel env var) and auto-reconciled by ~/zylos/umami/reconcile-umami-host.sh,
// which rewrites this line and pushes when the tunnel URL changes. Hardcoded so a
// stale Vercel UMAMI_HOST env var can't silently override it (that caused the
// 2026-06-12 analytics outage). Keep the assignment on a single line for the script.
const UMAMI_HOST = "https://encountered-flight-sept-michael.trycloudflare.com";
// Audit F1-P1-09: the collector can now be moved to a stable host without a
// code change by setting UMAMI_COLLECTOR_URL (https URL, origin only). A NEW
// name on purpose — the old UMAMI_HOST var is ignored, so a stale value left in
// Vercel cannot come back. Unset/invalid -> the line above (unchanged behaviour).
const COLLECTOR = resolveUmamiHost(process.env.UMAMI_COLLECTOR_URL, UMAMI_HOST);

// Audit F1-P1-10. Umami event payloads are well under 2 KB; anything bigger
// is not from our tracker.
const MAX_BODY_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 5000;

function json(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const body = await readBodyLimited(request, MAX_BODY_BYTES);
  if (body === null) return json(413, "payload_too_large");

  // Real visitor IP (see lib/client-ip.ts): our Hangzhou proxy's key-verified
  // X-JD-Client-IP first, then Vercel's headers. Sent in a custom header
  // because Cloudflare (tunnel) rewrites x-forwarded-for/x-real-ip with
  // Vercel's egress IP; Umami reads it via CLIENT_IP_HEADER=x-umami-client-ip.
  const clientIp = resolveClientIp(request.headers);
  try {
    const res = await fetch(`${COLLECTOR}/api/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": request.headers.get("user-agent") || "",
        "X-Umami-Client-IP": clientIp,
        "X-Forwarded-For": request.headers.get("x-forwarded-for") || "",
        "X-Real-IP": request.headers.get("x-real-ip") || "",
        Accept: request.headers.get("accept") || "",
        "Accept-Language": request.headers.get("accept-language") || "",
        Referer: request.headers.get("referer") || "",
      },
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const data = await res.text();
    return new Response(data, {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    // Collector down / tunnel rotated / timed out: answer quickly instead of
    // throwing a 500 (analytics must never surface as a site error).
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    console.error("[umami-proxy] upstream failed:", timedOut ? "timeout" : err);
    return json(timedOut ? 504 : 502, timedOut ? "upstream_timeout" : "upstream_unavailable");
  }
}
