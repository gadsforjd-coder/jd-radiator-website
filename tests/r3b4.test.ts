// Audit round 3, batch 4 (copy / claims / specs + store follow-ups).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEdit, afterEscape, afterLeave, afterSelect, type PickerSelection } from "../lib/picker-selection.ts";

// --- CountryPicker: Escape restores the selection being typed over ----------
type S = PickerSelection<string>;
const DE = "DE";

test("picker: editing a committed country invalidates it but remembers it", () => {
  const s = afterEdit<string>({ value: DE, restore: null });
  assert.deepEqual(s, { value: null, restore: DE });
});

test("picker: Escape after typing over a selection restores it", () => {
  let s: S = afterSelect(DE);
  s = afterEdit(s); // "Germanyx"
  s = afterEdit(s); // more keystrokes keep the original restore point
  s = afterEdit(s);
  assert.deepEqual(afterEscape(s), { value: DE, restore: null });
});

test("picker: leaving without Escape keeps the invalidation", () => {
  let s: S = afterEdit(afterSelect(DE));
  s = afterLeave(s);
  assert.deepEqual(s, { value: null, restore: null });
  // A later Escape has nothing to bring back.
  assert.deepEqual(afterEscape(afterEdit(s)), { value: null, restore: null });
});

test("picker: Escape with nothing committed stays empty", () => {
  assert.deepEqual(afterEscape<string>({ value: null, restore: null }), { value: null, restore: null });
  assert.deepEqual(afterEscape(afterEdit<string>({ value: null, restore: null })), { value: null, restore: null });
});

test("picker: Escape with an untouched selection keeps it", () => {
  assert.deepEqual(afterEscape(afterSelect(DE)), { value: DE, restore: null });
});

test("picker: a new pick after editing replaces the restore point", () => {
  let s: S = afterEdit(afterSelect(DE));
  s = afterSelect("FR");
  assert.deepEqual(afterEscape(afterEdit(s)), { value: "FR", restore: null });
});

test("CountryPicker wires Escape to afterEscape and edits to afterEdit", () => {
  const src = readFileSync(new URL("../components/CountryPicker.tsx", import.meta.url), "utf8");
  assert.match(src, /afterEscape\(\{ value, restore: restoreRef\.current \}\)/);
  assert.match(src, /afterEdit\(\{ value, restore: restoreRef\.current \}\)/);
  // closeAndSnap (blur / click outside) must drop the restore point.
  assert.match(src, /function closeAndSnap\(\) \{\n\s*restoreRef\.current = null;/);
});

// --- Quick inquiry: visible label is not the search placeholder -------------
test("QuickInquiry country label uses countryLabel, all callers pass it", () => {
  const qi = readFileSync(new URL("../app/[lang]/products/[slug]/QuickInquiry.tsx", import.meta.url), "utf8");
  assert.match(qi, /className=\{labelCls\}>\{countryDict\.countryLabel\}<\/label>/);
  for (const f of ["page.tsx", "products/page.tsx", "products/[slug]/page.tsx", "products/[slug]/BuyerProductPage.tsx"]) {
    const src = readFileSync(new URL(`../app/[lang]/${f}`, import.meta.url), "utf8");
    assert.match(src, /countryLabel: d\.contact\.formCountry/, f);
  }
});

// --- Claims / copy regressions ---------------------------------------------
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const LOCALES = ["en", "zh", "ru", "mn", "es"];

test("F3-P1-04: no category-wide CE claim in page meta", () => {
  const seo = read("lib/seo.ts");
  for (const bad of ["CE certified,", "通过 CE 认证", "Сертификат CE,", "CE гэрчилгээтэй, RAL", "Certificado CE,", "carry CE marking and"]) {
    assert.ok(!seo.includes(bad), bad);
  }
});

test("F3-P1-04: product intros claim CE only for steel panel models", () => {
  const src = read("lib/products.ts");
  const start = src.indexOf("export const productDescriptions");
  const block = src.slice(start, src.indexOf("\n};", start));
  const entries = block.split(/\n  "([a-z0-9-]+)": \{/).slice(1);
  assert.ok(entries.length >= 60, "parsed intro entries");
  for (let i = 0; i < entries.length; i += 2) {
    const slug = entries[i];
    if (/^jd-(11|21|22|33)k$/.test(slug)) continue;
    assert.ok(!/\bCE\b/.test(entries[i + 1]), `${slug} intro mentions CE`);
  }
  const meta = read("lib/productMeta.ts");
  assert.match(meta, /return p\.category === "panel" && !p\.factoryData;/);
});

test("F6-P1-10 (rev 12-16): current logo carries ® with reg. 64658297, never a nickname", () => {
  for (const l of ["zh", "en", "es", "ru", "mn"]) {
    const bp = JSON.parse(readFileSync(`content/brand-protection/${l}.json`, "utf8"));
    assert.ok(bp.markCaption.includes("®"), l);
    assert.ok(bp.markSub.includes("64658297"), l);
    assert.ok(!/旭日|rising sun|sol naciente|восходящее|мандах/i.test(bp.markAlt + bp.markCaption), l);
  }
  // The zh 如何识别正品 modal (BrandProtectionBar) was removed 2026-12-20 in
  // favour of the site-wide BrandNoticeBar; the logo caption now lives only in
  // content/brand-protection/*.json, checked above.
});

test("B15: zh About timeline has no export-market count, no 通过…认证", () => {
  const zh = JSON.parse(read("dictionaries/zh.json"));
  assert.ok(!/\d/.test(zh.about.h2015), zh.about.h2015);
  assert.ok(!zh.about.h2010.includes("通过"));
});

test("F3-P1-03: ru pressure unit is бар, never атм", () => {
  const src = read("lib/products.ts");
  assert.ok(!src.includes('"атм"'));
  assert.ok(!/\d (bar|атм)(?!\p{L})/u.test(read("content/faq-guide/ru.json")));
  assert.ok(/\d (bar|атм)(?!\p{L})/u.test("1,0 МПа (10 атм)")); // the check bites
});

test("F2-P1-07: faq-guide limits weight/water claim to 300-700 mm", () => {
  for (const l of LOCALES) assert.ok(read(`content/faq-guide/${l}.json`).includes("300–700"), l);
});
