// Per-IP rate limit for the inquiry API routes (audit #5, 2026-12-16).
//
// Same honest limitation as lib/anti-bot.ts: counters live in per-instance
// memory (no paid KV on this plan), so they reset when a serverless instance
// recycles and are not shared across instances. That still stops one client
// hammering the form; it is not a hard distributed quota.

import { forwardedIp, trustedProxyClientIp } from "./client-ip";

export const RATE_WINDOW_MS = 10 * 60_000;
// Main inquiry: 5 submissions per IP per 10 minutes.
export const INQUIRY_RATE_MAX = 5;
// Attachments are counted in their own bucket. Each inquiry may carry up to
// MAX_INQUIRY_FILES (8) uploads, so 5 × 8 = 40 lets anyone within the inquiry
// limit send every file without ever hitting this one.
export const FILES_RATE_MAX = 40;

const buckets = new Map<string, number[]>();

export function clientIp(headers: Headers): string {
  return (
    trustedProxyClientIp(headers) ||
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    forwardedIp(headers) ||
    "unknown"
  );
}

/** Records one hit; returns false when the key is over its limit. */
export function allowHit(key: string, max: number, windowMs = RATE_WINDOW_MS): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  // Keep memory bounded on a long-lived instance.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.length || now - v[v.length - 1] >= windowMs) buckets.delete(k);
    }
  }
  return true;
}

/** Gives back the most recent hit (used when every delivery channel failed,
 *  so a visitor retrying after our outage is not counted against). */
export function refundHit(key: string): void {
  const hits = buckets.get(key);
  if (hits && hits.length) hits.pop();
}

/** Seconds until the oldest hit in the window expires (for Retry-After). */
export function retryAfterSec(key: string, windowMs = RATE_WINDOW_MS): number {
  const hits = buckets.get(key) || [];
  if (!hits.length) return 60;
  return Math.max(1, Math.ceil((hits[0] + windowMs - Date.now()) / 1000));
}

// Friendly, localized text shown by the forms on 429.
const RATE_MSG: Record<string, string> = {
  en: "You have sent several inquiries in a short time. Please wait a few minutes before sending another, or email us directly:",
  zh: "短时间内提交次数较多，请过几分钟再提交，或直接发邮件给我们：",
  ru: "Вы отправили несколько запросов за короткое время. Подождите несколько минут или напишите нам напрямую:",
  es: "Ha enviado varias consultas en poco tiempo. Espere unos minutos antes de enviar otra o escríbanos directamente:",
  mn: "Та богино хугацаанд хэд хэдэн хүсэлт илгээлээ. Хэдэн минут хүлээгээд дахин илгээнэ үү, эсвэл шууд имэйл бичнэ үү:",
};
export function rateLimitMessage(locale?: string): string {
  return RATE_MSG[locale || ""] || RATE_MSG.en;
}
