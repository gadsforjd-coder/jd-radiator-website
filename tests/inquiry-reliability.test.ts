// Inquiry reliability (audit r3 batch 1): upload credential, file headers,
// attachment limit, retry idempotency. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  signUploadToken, verifyUploadToken, tokenExpiry, UPLOAD_TOKEN_TTL_MS, UPLOAD_SESSION_MAX_MS,
} from "../lib/upload-token.ts";
import { headerMatchesExt, isImageHeader } from "../lib/file-magic.ts";
import { MAX_INQUIRY_FILES, MAX_IMAGES, MAX_DOCS, attachmentCountError } from "../lib/inquiry-limits.ts";
import {
  DedupStore, cleanSubmitKey, ledgerKeyTag, newSubmitKey, nextAttempt,
} from "../lib/inquiry-dedup.ts";

const SECRET = "test-secret-0123456789abcdef";
const T0 = Date.UTC(2026, 11, 16, 8, 0, 0);
const claims = { id: "INQ-20261216-080000-AB", n: 3, l: 1 as const, exp: T0 + UPLOAD_TOKEN_TTL_MS };

// ── F1-P0-03 / B09 upload credential ────────────────────────────────────
test("token round-trips its claims", () => {
  const v = verifyUploadToken(signUploadToken(claims, SECRET), SECRET, T0 + 1000);
  assert.deepEqual(v, { ok: true, claims });
});

test("token: wrong secret, tampered payload/signature, junk → rejected", () => {
  const tok = signUploadToken(claims, SECRET);
  assert.deepEqual(verifyUploadToken(tok, "another-secret-0123456789", T0), { ok: false, reason: "bad_signature" });
  const [v, p, s] = tok.split(".");
  const forged = Buffer.from(JSON.stringify({ i: "INQ-20261216-080000-ZZ", n: 8, l: 1, e: claims.exp })).toString("base64url");
  assert.equal(verifyUploadToken(`${v}.${forged}.${s}`, SECRET, T0).ok, false);
  assert.equal(verifyUploadToken(`${v}.${p}.${s.slice(0, -2)}AA`, SECRET, T0).ok, false);
  for (const junk of ["", "abc", "v1..", "v2.x.y", "v1.x"]) {
    assert.deepEqual(verifyUploadToken(junk, SECRET, T0), { ok: false, reason: "malformed" });
  }
});

test("token expires; renewal extends but never past the session cap", () => {
  const tok = signUploadToken(claims, SECRET);
  assert.deepEqual(verifyUploadToken(tok, SECRET, claims.exp + 1), { ok: false, reason: "expired" });
  // Slow network: 8 files × 125 s with no renewal at all still fits one TTL.
  assert.ok(8 * 125_000 < UPLOAD_TOKEN_TTL_MS);
  assert.equal(tokenExpiry(T0 + 60_000, T0), T0 + 60_000 + UPLOAD_TOKEN_TTL_MS);
  assert.equal(tokenExpiry(T0 + UPLOAD_SESSION_MAX_MS - 1000, T0), T0 + UPLOAD_SESSION_MAX_MS);
});

// ── F1-P1-04 file header check ──────────────────────────────────────────
const bytes = (...a: (number | string)[]) =>
  new Uint8Array(a.flatMap((x) => (typeof x === "string" ? Array.from(x, (c) => c.charCodeAt(0)) : [x])));
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10);
const PNG = bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a, 0, 0);
const WEBP = bytes("RIFF", 0, 0, 0, 0, "WEBP");
const HEIC = bytes(0, 0, 0, 0x18, "ftypheic", 0, 0);
const PDF = bytes("%PDF-1.7\n");
const ZIP = bytes(0x50, 0x4b, 0x03, 0x04, 0x14, 0);
const OLE = bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
const EXE = bytes("MZ", 0x90, 0);
const HTML = bytes("<!DOCTYPE html><script>");

test("headers that match their extension pass", () => {
  assert.ok(headerMatchesExt("jpg", JPEG));
  assert.ok(headerMatchesExt("png", PNG));
  assert.ok(headerMatchesExt("webp", WEBP));
  assert.ok(headerMatchesExt("heic", HEIC));
  assert.ok(headerMatchesExt("gif", bytes("GIF89a")));
  assert.ok(headerMatchesExt("tif", bytes(0x49, 0x49, 0x2a, 0)));
  assert.ok(headerMatchesExt("pdf", PDF));
  assert.ok(headerMatchesExt("pdf", bytes("\n\n  %PDF-1.4"))); // leading junk ≤ 1 KB
  assert.ok(headerMatchesExt("docx", ZIP));
  assert.ok(headerMatchesExt("xlsx", ZIP));
  assert.ok(headerMatchesExt("doc", OLE));
  assert.ok(headerMatchesExt("xls", OLE));
  assert.ok(headerMatchesExt("doc", bytes("{\\rtf1\\ansi")));
});

test("lenient within a family: image under another image ext, Office under the other container", () => {
  assert.ok(headerMatchesExt("jpg", PNG));
  assert.ok(headerMatchesExt("DOC", ZIP));
  assert.ok(headerMatchesExt("xlsx", OLE));
});

test("renamed executables / html / cross-family files are refused", () => {
  for (const ext of ["jpg", "png", "pdf", "doc", "docx", "xls", "xlsx"]) {
    assert.equal(headerMatchesExt(ext, EXE), false, `exe as .${ext}`);
    assert.equal(headerMatchesExt(ext, HTML), false, `html as .${ext}`);
    assert.equal(headerMatchesExt(ext, new Uint8Array()), false, `empty .${ext}`);
  }
  assert.equal(headerMatchesExt("pdf", JPEG), false);
  assert.equal(headerMatchesExt("jpg", PDF), false);
  assert.equal(headerMatchesExt("docx", PDF), false);
  assert.equal(headerMatchesExt("exe", EXE), false);
  assert.equal(isImageHeader(bytes(0, 0, 0, 0x18, "ftypmp42")), false); // MP4 is not HEIF
});

// ── B17 one attachment limit ────────────────────────────────────────────
test("attachment limit is 8 = 5 images + 3 documents; 9 is an explicit error", () => {
  assert.equal(MAX_INQUIRY_FILES, 8);
  assert.equal(MAX_IMAGES + MAX_DOCS, MAX_INQUIRY_FILES);
  assert.equal(attachmentCountError(0), null);
  assert.equal(attachmentCountError(8), null);
  assert.equal(attachmentCountError(9), "too_many_files");
});

// ── F1-P1-06 retry idempotency ──────────────────────────────────────────
test("submit key: format check, fresh keys valid and distinct, tag", () => {
  const k = newSubmitKey();
  assert.equal(cleanSubmitKey(k), k);
  assert.notEqual(newSubmitKey(), k);
  for (const bad of ["", "short", "x".repeat(65), "has space 1234567890", "k:abc/def0123456789", 12345678901234567, null]) {
    assert.equal(cleanSubmitKey(bad), "");
  }
  assert.equal(ledgerKeyTag("abc"), "k:abc");
});

test("same form fill keeps its key across retries; a new fill gets a new one", () => {
  let n = 0;
  const mk = () => `key-${++n}-0123456789abcdef`;
  const a1 = nextAttempt(null, mk);
  const a2 = nextAttempt(a1, mk);
  const a3 = nextAttempt(a2, mk);
  assert.deepEqual([a1.attempt, a2.attempt, a3.attempt], [1, 2, 3]);
  assert.equal(a2.key, a1.key);
  assert.equal(a3.key, a1.key);
  assert.notEqual(nextAttempt(null, mk).key, a1.key);
});

test("dedup store: same key → same result, fn runs once", async () => {
  const store = new DedupStore<string>();
  let calls = 0;
  const fn = async () => `INQ-${++calls}`;
  assert.deepEqual(await store.run("k1", fn), { value: "INQ-1", dup: false });
  assert.deepEqual(await store.run("k1", fn), { value: "INQ-1", dup: true });
  assert.deepEqual(await store.run("k2", fn), { value: "INQ-2", dup: false });
  assert.equal(calls, 2);
});

test("dedup store: a retry arriving while the first attempt runs waits for it", async () => {
  const store = new DedupStore<string>();
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const slow = async () => {
    calls++;
    await gate;
    return "INQ-A";
  };
  const first = store.run("k", slow);
  const second = store.run("k", slow);
  release();
  assert.deepEqual(await first, { value: "INQ-A", dup: false });
  assert.deepEqual(await second, { value: "INQ-A", dup: true });
  assert.equal(calls, 1);
});

test("dedup store: a failed attempt is not remembered, so its retry runs", async () => {
  const store = new DedupStore<string>();
  let calls = 0;
  const flaky = async () => (++calls === 1 ? null : "INQ-B");
  assert.deepEqual(await store.run("k", flaky), { value: null, dup: false });
  assert.deepEqual(await store.run("k", flaky), { value: "INQ-B", dup: false });
  assert.deepEqual(await store.run("k", flaky), { value: "INQ-B", dup: true });
});

test("dedup store: entries expire after the TTL and the size stays bounded", async () => {
  let now = 0;
  const store = new DedupStore<string>(1000, 3, () => now);
  await store.run("a", async () => "1");
  now = 1001;
  assert.equal(store.get("a"), null);
  for (const k of ["b", "c", "d", "e"]) await store.run(k, async () => k);
  assert.equal(store.get("b"), null); // oldest dropped
  assert.equal(store.get("e"), "e");
});
