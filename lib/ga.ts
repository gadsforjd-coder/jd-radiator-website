// GA4 event mirror (G-KS8QG43DVH, configured in app/layout.tsx).
// Safe no-op when gtag hasn't loaded or is blocked. Only non-PII params
// (who = salesperson name, src = placement, form_location, country).
export function gaEvent(name: string, params?: Record<string, unknown>) {
  try {
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", name, params ?? {});
  } catch {}
}
