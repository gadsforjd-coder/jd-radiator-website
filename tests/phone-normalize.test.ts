// Phone display normalization (audit B07, Kathy 12-16). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_PHONE_DIGITS, normalizePhone, phoneDigitCount } from "../lib/phone-normalize.ts";

const d = (p: string, dc: string) => normalizePhone(p, dc).display;

test("picked code also typed with + / 00 → one code", () => {
  assert.equal(d("+86 186 1234 5678", "86"), "+86 186 1234 5678");
  assert.equal(d("0086 18612345678", "86"), "+86 18612345678");
  assert.equal(d("+8618612345678", "86"), "+86 18612345678");
});

test("picked code typed without + / 00 → one code (店小二 12-16)", () => {
  assert.equal(d("8618612345678", "86"), "+86 18612345678");
  assert.equal(d("79161234567", "7"), "+7 9161234567");
  assert.equal(d("86 186 1234 5678", "86"), "+86 186 1234 5678");
});

test("national numbers are not mistaken for a typed code", () => {
  assert.equal(d("18612345678", "86"), "+86 18612345678");
  assert.equal(d("9161234567", "7"), "+7 9161234567");
  assert.equal(d("8 916 123 45 67", "7"), "+7 8 916 123 45 67");
  assert.equal(d("99112345", "976"), "+976 99112345");
  assert.equal(d("7712345", "7"), "+7 7712345"); // too short to strip
});

test("strip only when exactly the national length remains (店小二 12-16 #2)", () => {
  // Kazakhstan mobiles: 10 digits starting 7 under +7 — must not be eaten.
  assert.equal(d("7012345678", "7"), "+7 7012345678");
  assert.equal(d("701 234 5678", "7"), "+7 701 234 5678");
  assert.equal(d("77012345678", "7"), "+7 7012345678");
  assert.equal(d("97699112345", "976"), "+976 99112345");
  assert.equal(d("998901234567", "998"), "+998 901234567");
  assert.equal(d("375291234567", "375"), "+375 291234567");
  // Variable-length countries (Germany) are never stripped.
  assert.equal(d("4915112345678", "49"), "+49 4915112345678");
  // One digit too many / too few → left as typed.
  assert.equal(d("861861234567", "86"), "+86 861861234567");
  assert.equal(d("86186123456789", "86"), "+86 86186123456789");
});

test("number's own code differs → own code wins, with a note", () => {
  const r = normalizePhone("+86 186 1234 5678", "7");
  assert.equal(r.mismatch, true);
  assert.equal(r.display, "+86 186 1234 5678（注：所选区号 +7，号码自带 +86，已按号码自带区号）");
  assert.equal(d("+7 777 123 4567", "7"), "+7 777 123 4567");
});

test("no picked code: + kept, 00 → +", () => {
  assert.equal(d("0086 186 1234 5678", ""), "+86 186 1234 5678");
  assert.equal(d("186 1234 5678", ""), "186 1234 5678");
});

test("phone needs at least 6 digits", () => {
  // Same check lib/inquiry-validate.ts and both forms apply.
  const ok = (p: string) => phoneDigitCount(p) >= MIN_PHONE_DIGITS;
  assert.equal(ok("12345"), false);
  assert.equal(ok("+86 1"), false);
  assert.equal(ok("123 456"), true);
});
