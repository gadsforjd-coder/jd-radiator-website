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
