// Audit B06 (鲁总 12-16): listed heights without catalog rows → "contact sales
// for this height's output" instead of "no suitable size"; data untouched.
import { test } from "node:test";
import assert from "node:assert/strict";
import { untabledHeightsInSlot, designerRec, parseHeights } from "../lib/sizing.ts";
import { HEAT_TABLE } from "../lib/heatTable.ts";
import { readFileSync } from "node:fs";

// lib/products.ts has extensionless imports node can't load → read its rows as text.
const SRC = readFileSync(new URL("../lib/products.ts", import.meta.url), "utf8");
const row = (slug: string) => SRC.split("\n").find((l) => l.includes(`slug: "${slug}"`))!;
const hl = (slug: string) => parseHeights(row(slug).match(/heights: "([^"]+)"/)![1]);
const isDesigner = (slug: string) => row(slug)?.includes('category: "designer"');
const ask = (slug: string, h: number) => untabledHeightsInSlot(HEAT_TABLE[slug], hl(slug), h);

test("JDSC slot 1000: no catalog row fits → ask 600 (was no suitable size)", () => {
  assert.equal(designerRec(HEAT_TABLE.jdsc, 500, 1000, 0), null);
  assert.deepEqual(ask("jdsc", 1000), [600]);
});
test("JD50/25JZ slot 1500: only 1800 in catalog → ask 600 / 1200 / 1500", () => {
  assert.equal(designerRec(HEAT_TABLE["jd50-25jz"], 500, 1500, 0), null);
  assert.deepEqual(ask("jd50-25jz", 1500), [600, 1200, 1500]);
});
test("JD60/15 slot 1500: 600 fits → normal pick, taller 1200/1500 flagged", () => {
  assert.notEqual(designerRec(HEAT_TABLE["jd60-15"], 500, 1500, 0), null);
  assert.deepEqual(ask("jd60-15", 1500), [1200, 1500]);
});
test("JD50/25 slot 1700: tabled 1600 is the tallest fit → nothing to ask (1600 unchanged)", () => {
  assert.deepEqual(ask("jd50-25", 1700), []);
});
test("the 7 consistent designer models and no-limit slots never ask", () => {
  for (const s of ["jd25y", "jd25-28", "jd30f", "jd30-15", "jd40-12l", "jd40-15", "jd5022"])
    for (const h of [0, 400, 700, 1300, 1600, 2000]) assert.deepEqual(ask(s, h), [], `${s} ${h}`);
  for (const s of Object.keys(HEAT_TABLE).filter(isDesigner))
    assert.deepEqual(ask(s, 0), [], s);
});
