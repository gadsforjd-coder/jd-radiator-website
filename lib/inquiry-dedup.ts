// Retry idempotency for inquiry submissions (audit F1-P1-06).
//
// The browser generates ONE submit key per form fill and sends it with every
// attempt (a retry after a timeout or network error reuses it). The server
// answers a repeated key with the inquiry it already created — no second 台账
// row, no second Feishu notification.
//
// Store, two layers (no shared KV on this Vercel plan):
//   1. DedupStore below — per-instance memory. Catches a retry landing on the
//      same warm instance, including one that arrives while the first attempt
//      is still running (it waits for that attempt's result).
//   2. The Feishu 台账 itself — the key is written into the 来源页 cell as
//      "k:<key>" and a RETRY (attempt > 1) that misses the memory layer looks
//      it up there, so it also works across instances / cold starts. First
//      attempts skip the lookup, so a normal submit pays no extra latency.
//
// Dependency-free (browser + server) so node:test can import it.

export const SUBMIT_KEY_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** The key if well-formed, else "" (= no dedup; the submission still goes through). */
export function cleanSubmitKey(v: unknown): string {
  return typeof v === "string" && SUBMIT_KEY_RE.test(v) ? v : "";
}

/** Tag written to / searched in the 台账 来源页 cell. */
export function ledgerKeyTag(key: string): string {
  return `k:${key}`;
}

/** Browser: a fresh random key (one per form fill). */
export function newSubmitKey(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, "");
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Per-instance dedup store. `run(key, fn)` runs fn once per key: a later call
 * with the same key gets the stored result (dup: true) — or, while the first
 * call is still running, waits for it. Only successful (non-null) results are
 * kept; a failed attempt leaves nothing behind, so its retry runs normally.
 */
export class DedupStore<T> {
  private done = new Map<string, { value: T; at: number }>();
  private pending = new Map<string, Promise<T | null>>();
  private ttlMs: number;
  private maxEntries: number;
  private now: () => number;
  // Plain fields (no parameter properties) so Node's type stripping can load it.
  constructor(ttlMs = 60 * 60_000, maxEntries = 2000, now: () => number = Date.now) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
  }

  get(key: string): T | null {
    const e = this.done.get(key);
    if (!e) return null;
    if (this.now() - e.at > this.ttlMs) {
      this.done.delete(key);
      return null;
    }
    return e.value;
  }

  async run(key: string, fn: () => Promise<T | null>): Promise<{ value: T | null; dup: boolean }> {
    const hit = this.get(key);
    if (hit !== null) return { value: hit, dup: true };
    const inflight = this.pending.get(key);
    if (inflight) {
      const v = await inflight;
      if (v !== null) return { value: v, dup: true };
    }
    const p = fn();
    this.pending.set(key, p);
    try {
      const v = await p;
      if (v !== null) this.set(key, v);
      return { value: v, dup: false };
    } finally {
      if (this.pending.get(key) === p) this.pending.delete(key);
    }
  }

  set(key: string, value: T): void {
    this.done.set(key, { value, at: this.now() });
    if (this.done.size > this.maxEntries) {
      const t = this.now();
      for (const [k, e] of this.done) if (t - e.at > this.ttlMs) this.done.delete(k);
      // Still too big: drop the oldest (Map keeps insertion order).
      while (this.done.size > this.maxEntries) {
        const first = this.done.keys().next().value as string;
        this.done.delete(first);
      }
    }
  }
}

/** One form fill's submit session: same key on every attempt, attempt 1, 2, … */
export type SubmitSession = { key: string; attempt: number };

/** Browser: start the next attempt (a new session only when there is none). */
export function nextAttempt(s: SubmitSession | null, mkKey: () => string = newSubmitKey): SubmitSession {
  return s ? { key: s.key, attempt: s.attempt + 1 } : { key: mkKey(), attempt: 1 };
}
