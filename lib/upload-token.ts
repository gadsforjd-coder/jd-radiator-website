// Upload credential for inquiry attachments (audit F1-P0-03, B09).
//
// /api/inquiry returns a token signed with INQUIRY_UPLOAD_SECRET (HMAC-SHA256)
// over the inquiry id, the number of files declared at submit time, whether a
// 台账 row exists and an expiry. /api/inquiry/files trusts only what the token
// says — not the id / total the browser posts — so only the submitter who got
// the id from our server can attach files to it, and never more than declared.
//
// Lifetime (B09): each token is valid for UPLOAD_TOKEN_TTL_MS; every verified
// upload response carries a renewed token, so a slow batch (8 files × up to
// 125 s each) keeps a valid credential. Renewal never extends past
// UPLOAD_SESSION_MAX_MS after the inquiry was created.
//
// Pure (secret and clock are parameters) so node:test can cover it.

import { createHmac, timingSafeEqual } from "node:crypto";

export const UPLOAD_TOKEN_TTL_MS = 20 * 60_000; // > 8 × 125 s even unrenewed
export const UPLOAD_SESSION_MAX_MS = 2 * 60 * 60_000;

export type UploadClaims = {
  id: string; // inquiry id
  n: number; // declared attachment count
  l: 0 | 1; // 1 = a 台账 row was created for this id
  exp: number; // ms since epoch
};

export type VerifyResult =
  | { ok: true; claims: UploadClaims }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

const b64u = (b: Buffer) => b.toString("base64url");

function sig(payload: string, secret: string): string {
  return b64u(createHmac("sha256", secret).update(`v1.${payload}`).digest());
}

/** Expiry for a token issued/renewed at `now` for a session that began at `start`. */
export function tokenExpiry(now: number, start: number): number {
  return Math.min(now + UPLOAD_TOKEN_TTL_MS, start + UPLOAD_SESSION_MAX_MS);
}

export function signUploadToken(c: UploadClaims, secret: string): string {
  const payload = b64u(Buffer.from(JSON.stringify({ i: c.id, n: c.n, l: c.l, e: c.exp })));
  return `v1.${payload}.${sig(payload, secret)}`;
}

export function verifyUploadToken(token: string, secret: string, now: number): VerifyResult {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3 || parts[0] !== "v1" || !parts[1] || !parts[2]) {
    return { ok: false, reason: "malformed" };
  }
  const expected = Buffer.from(sig(parts[1], secret));
  const got = Buffer.from(parts[2]);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) {
    return { ok: false, reason: "bad_signature" };
  }
  let p: { i?: unknown; n?: unknown; l?: unknown; e?: unknown };
  try {
    p = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (
    typeof p.i !== "string" ||
    !Number.isInteger(p.n) ||
    (p.n as number) < 0 ||
    (p.l !== 0 && p.l !== 1) ||
    typeof p.e !== "number"
  ) {
    return { ok: false, reason: "malformed" };
  }
  if (now > p.e) return { ok: false, reason: "expired" };
  return { ok: true, claims: { id: p.i, n: p.n as number, l: p.l, exp: p.e } };
}
