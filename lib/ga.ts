// GA4 event mirror (G-KS8QG43DVH, configured in app/layout.tsx).
// Safe no-op when gtag hasn't loaded or is blocked. Only non-PII params
// (who = salesperson name, src = placement, form_location, country).
export function gaEvent(name: string, params?: Record<string, unknown>) {
  try {
    const w = window as unknown as { gtag?: (...a: unknown[]) => void; dataLayer?: unknown[] };
    if (w.gtag) { w.gtag("event", name, params ?? {}); return; }
    // gtag is defined by an afterInteractive script, so events fired on mount
    // (e.g. sizing_mode deep-link entry) can run first. Queue them the way
    // gtag itself does — gtag.js only honours `arguments` objects, not arrays.
    w.dataLayer = w.dataLayer || [];
    const dl = w.dataLayer;
    (function (..._a: unknown[]) { dl.push(arguments); })("event", name, params ?? {});
  } catch {}
}
