// In-memory sliding-window rate limiter shared by lib/anti-bot.ts (page
// routes) and lib/rate-limit.ts (inquiry APIs). Audit F2-P1-02 / F2-P1-03.
//
// - Check-then-record: a request that is rejected is NOT recorded, so a
//   blocked client is free again as soon as its accepted hits age out (it
//   cannot keep itself locked out forever by retrying).
// - Bounded memory: expired keys are swept at most once per window (not on
//   every request once the Map is large), and if the Map is still over
//   `maxKeys` after a sweep the least-recently-active keys are evicted.
//   Each key keeps at most `max` timestamps (never more than its limit).
//
// Same honest limitation as before: per-instance memory, reset when a
// serverless instance recycles, not shared across instances.
//
// No imports on purpose, so `node --test` can load it directly.

export type HitResult = { allowed: boolean; retryAfterSec: number };

export type SlidingWindowLimiter = {
  /** Decide first, then record only if allowed. */
  hit(key: string, max: number, now?: number): HitResult;
  /** Give back the most recent recorded hit for `key`. */
  refund(key: string): void;
  /** Seconds until the oldest recorded hit for `key` leaves the window. */
  retryAfter(key: string, now?: number): number;
  /** Number of tracked keys (tests / diagnostics). */
  size(): number;
};

export function createSlidingWindowLimiter(windowMs: number, maxKeys = 10_000): SlidingWindowLimiter {
  // Map iteration order = insertion order; a key is re-inserted on every
  // recorded hit, so the first keys are the least recently active ones.
  const buckets = new Map<string, number[]>();
  let nextSweepAt = 0;

  function live(key: string, now: number): number[] {
    const times = buckets.get(key);
    if (!times) return [];
    const start = now - windowMs;
    let i = 0;
    while (i < times.length && times[i] <= start) i++;
    return i ? times.slice(i) : times;
  }

  function sweep(now: number): void {
    const start = now - windowMs;
    for (const [k, times] of buckets) {
      if (!times.length || times[times.length - 1] <= start) buckets.delete(k);
    }
    // Still too many active keys (e.g. a flood from many IPs): drop the least
    // recently active ones. Worst case they get a fresh window — acceptable
    // for a best-effort limiter, and it caps memory.
    if (buckets.size > maxKeys) {
      let excess = buckets.size - maxKeys;
      for (const k of buckets.keys()) {
        if (excess-- <= 0) break;
        buckets.delete(k);
      }
    }
  }

  function retryAfterFrom(times: number[], now: number): number {
    if (!times.length) return Math.max(1, Math.ceil(windowMs / 1000));
    return Math.max(1, Math.ceil((times[0] + windowMs - now) / 1000));
  }

  return {
    hit(key, max, now = Date.now()) {
      // Amortised cleanup: a full scan at most once per window, or when the
      // hard cap is exceeded — never a full scan on every request.
      if (now >= nextSweepAt || buckets.size > maxKeys) {
        sweep(now);
        nextSweepAt = now + windowMs;
      }
      const times = live(key, now);
      if (times.length >= max) {
        // Rejected: keep the pruned list but do NOT record this attempt.
        if (times.length) buckets.set(key, times);
        else buckets.delete(key);
        return { allowed: false, retryAfterSec: retryAfterFrom(times, now) };
      }
      const next = times.concat(now);
      buckets.delete(key); // move to the back (most recently active)
      buckets.set(key, next);
      return { allowed: true, retryAfterSec: 0 };
    },
    refund(key) {
      const times = buckets.get(key);
      if (!times || !times.length) return;
      const next = times.slice(0, -1);
      if (next.length) buckets.set(key, next);
      else buckets.delete(key);
    },
    retryAfter(key, now = Date.now()) {
      return retryAfterFrom(live(key, now), now);
    },
    size() {
      return buckets.size;
    },
  };
}
