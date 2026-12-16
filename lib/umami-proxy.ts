// Helpers for app/api/send (Umami proxy). Audit F1-P1-09 / F1-P1-10.
// No imports on purpose, so `node --test` can load it directly.

/** Origin of an https collector URL from env, or `fallback` if unset/invalid. */
export function resolveUmamiHost(envValue: string | undefined, fallback: string): string {
  const raw = (envValue ?? "").trim();
  if (!raw) return fallback;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password) return fallback;
    return u.origin;
  } catch {
    return fallback;
  }
}

/**
 * Read a request body as text, giving up once it exceeds `maxBytes`.
 * Returns null when the body is too large (declared or actual size) or the
 * stream fails, so the caller can answer 413 without buffering it all.
 */
export async function readBodyLimited(request: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder().decode(buf);
}
