// Calculator acceptance cases (店小二 / owner, 2026-12-16): v1.3 single-unit
// rule + v1.2 "one snapshot" recompute.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  computeSizing, computeFromWatts, recommendPanels, pickPanel, surplusPct, designerRec, towelRec,
  outputAtSupply, outputAtSupplyExact, outputAtHeight, parseHeights, parseRange, tallestFittingHeight,
  sectionsFor, MAX_SECTIONS_PER_RADIATOR, SUPPLY_PRESETS,
} from "../lib/sizing.ts";
import { panelSizes, PANEL_EXPONENT } from "../lib/panelSizes.ts";

// Room 5×4×2.7, living, Russia (1.1), independent heating.
const need = (supply: number, insulation: "good" | "average" | "poor" = "average") =>
  computeSizing({ length: 5, width: 4, height: 2.7, room: "living", insulation, climateFactor: 1.1, supplyTemp: supply }).qRatedNeed;
const labels = (q: number, h: number, l: number) =>
  recommendPanels(panelSizes, q, h, l).map(({ slug, pick: p }) => `${slug} ${p.size.h}x${p.size.l} ${p.size.q}${p.enough ? "" : " short"}`);

test("75 °C, slot 600×1000: nothing single is enough → largest (33K 600×1000 2,285, short 385) leads", () => {
  const q = need(75);
  assert.equal(q, 2670);
  assert.deepEqual(labels(q, 600, 1000), ["jd-33k 600x1000 2285 short", "jd-22k 600x1000 1614 short", "jd-21k 600x1000 1265 short"]);
  assert.equal(q - 2285, 385);
});

// Audit B01 (12-16): panels are compared at the actual water temperature
// (room load 2,670 W vs the size's output at 55/45 °C), not rated vs the
// 1.3-converted rated need (5,190 vs 2,285 → "short 2,905").
test("55 °C, slot 600×1000: 33K 600×1000 (2,285 rated) gives 1,157 W at 55/45, short 1,513 of 2,670", () => {
  const s = computeSizing({ length: 5, width: 4, height: 2.7, room: "living", insulation: "average", climateFactor: 1.1, supplyTemp: 55 });
  assert.equal(s.qRatedNeed, 5190); // rated figure: reference only
  assert.equal(s.qRoom, 2670);
  const [first] = recommendPanels(panelSizes, s.qRoom, 600, 1000, 55, PANEL_EXPONENT);
  assert.equal(first.slug, "jd-33k");
  assert.equal(first.pick.size.q, 2285);
  assert.equal(first.pick.enough, false);
  assert.equal(Math.round(first.pick.out), 1157);
  assert.equal(Math.ceil(s.qRoom - first.pick.out), 1513);
});

test("75 °C, slot 900×1600: 22K 700×1600 2,901 (+9%) enough → first; 33K 600×1200 next; 21K short last", () => {
  const q = need(75);
  assert.deepEqual(labels(q, 900, 1600), ["jd-22k 700x1600 2901", "jd-33k 600x1200 2742", "jd-21k 700x1600 2287 short"]);
  assert.equal(surplusPct(2901, q), 9);
});

test("no size fits the slot → empty (the only 'does not fit' case)", () => {
  assert.deepEqual(recommendPanels(panelSizes, 1000, 250, 1000), []);
  assert.equal(pickPanel(panelSizes["jd-22k"], 1000, 600, 250), null);
});

test("designer / towel never return a unit count: largest single when short", () => {
  const rows = [
    { cfg: "SD" as const, h: 600, w: 500, d: 60, pipes: 10, watt: 800 },
    { cfg: "SD" as const, h: 600, w: 400, d: 60, pipes: 8, watt: 640 },
  ];
  const pick = designerRec(rows, 2000, 600, 600);
  assert.equal(pick?.watt, 800);
  assert.equal(pick?.enough, false);
  assert.ok(!("units" in (pick ?? {})));
  const towel = towelRec([{ h: 800, w: 400, d: 55, bars: 8, watt: 304 }], 1000, 1000, 1000);
  assert.equal(towel?.enough, false);
});

test("v1.2: changing insulation recomputes from the same snapshot (average → poor: 2,670 → 3,270 room load)", () => {
  const load = (ins: "average" | "poor") =>
    computeSizing({ length: 5, width: 4, height: 2.7, room: "living", insulation: ins, climateFactor: 1.1, supplyTemp: 75 }).qRoom;
  assert.equal(load("average"), 2670);
  assert.equal(load("poor"), 3270);
});

// ── Audit B01 (12-16): recommendation and size table on ONE basis ──────────
test("B01: independent, 1,170 W known, 55/45 °C, slot 600×1000 → 33K 600×1000 is NOT enough in both the recommendation and the size table", () => {
  const s = computeFromWatts(1170, 55);
  assert.equal(s.qRoom, 1170);
  assert.equal(s.qRatedNeed, 2270); // old path: 2,285 ≥ 2,270 → wrongly "enough"
  const recs = recommendPanels(panelSizes, s.qRoom, 600, 1000, 55, PANEL_EXPONENT);
  assert.ok(recs.every((r) => !r.pick.enough), "no preferred panel may be called enough");
  const [first] = recs;
  assert.equal(first.slug, "jd-33k");
  assert.deepEqual([first.pick.size.h, first.pick.size.l, first.pick.size.q], [600, 1000, 2285]);
  // Size table cell (PanelSizeTable) for the same row at 55/45 °C.
  const cell = outputAtSupply(2285, 55, PANEL_EXPONENT["jd-33k"]);
  assert.equal(cell, 1157);
  assert.ok(cell < 1170);
  assert.equal(Math.round(first.pick.out), cell);
  assert.equal(Math.ceil(s.qRoom - first.pick.out), 13);
  // Product-page sizer on the 33K page uses the same pickPanel call.
  const pp = pickPanel(panelSizes["jd-33k"], s.qRoom, 600, 1000, 55, PANEL_EXPONENT["jd-33k"]);
  assert.equal(pp?.enough, false);
  assert.equal(pp?.size.l, 1000);
});

test("B01: for every panel row and flow preset, 'enough' == (unrounded table output ≥ load), and the table cell is that output rounded", () => {
  for (const [slug, rows] of Object.entries(panelSizes)) {
    const n = PANEL_EXPONENT[slug];
    for (const supply of SUPPLY_PRESETS) {
      for (const r of rows) {
        const exact = outputAtSupplyExact(r.q, supply, n, r.q30);
        assert.equal(outputAtSupply(r.q, supply, n, r.q30), Math.round(exact));
        if (supply === 55 && r.q30) assert.equal(exact, r.q30); // 22K: declared ΔT30
        for (const load of [Math.floor(exact), Math.ceil(exact) + 1]) {
          const pick = pickPanel([r], load, 0, 0, supply, n);
          assert.equal(pick?.enough, exact >= load, `${slug} ${r.h}x${r.l} @${supply} load ${load}`);
        }
      }
    }
  }
});

test("B01: at 75/65 °C (ΔT50) the panel output is the rated row value", () => {
  const r = panelSizes["jd-22k"].find((x) => x.h === 600 && x.l === 1000)!;
  assert.equal(outputAtSupplyExact(r.q, 75, PANEL_EXPONENT["jd-22k"], r.q30), r.q);
});

// ── Audit B02 (12-16): 30-section boundary, same rule in both entries ──────
// JDGZ4 spec read from lib/products.ts (that module itself is not importable
// here without a bundler).
function specOf(slug: string) {
  const src = readFileSync(new URL("../lib/products.ts", import.meta.url), "utf8");
  const line = src.split("\n").find((l) => l.includes(`slug: "${slug}"`))!;
  const heights = /heights: "([^"]+)"/.exec(line)![1];
  const heatRange = /heatRange: "([^"]+)"/.exec(line)![1];
  return { heightList: parseHeights(heights), ...parseRange(heatRange) };
}
const jdgz4 = specOf("jdgz4");
// Standalone calculator: tallest listed height that fits the slot.
const calcSections = (q: number, installH: number) => {
  const h = tallestFittingHeight(jdgz4.heightList, installH)!;
  return sectionsFor(q, outputAtHeight(h, jdgz4.heightList, jdgz4.min, jdgz4.max));
};
// Product-page sizer: the chosen section height (500 mm here).
const sizerSections = (q: number, h: number) => sectionsFor(q, outputAtHeight(h, jdgz4.heightList, jdgz4.min, jdgz4.max));

test("B02: central, living, 3,150 W, 75/65 °C, slot 500×3000, JDGZ4 → 31 sections (beyond 30) in BOTH entries", () => {
  assert.equal(MAX_SECTIONS_PER_RADIATOR, 30);
  const s = computeFromWatts(3150, 75);
  assert.equal(s.qRatedNeed, 3150);
  const per = outputAtHeight(500, jdgz4.heightList, jdgz4.min, jdgz4.max);
  assert.ok(Math.abs(per - 104.6667) < 1e-3);
  assert.equal(Math.ceil(3150 / Math.round(per)), 30); // the old pre-rounded calculator path
  const calc = calcSections(s.qRatedNeed, 500);
  const sizer = sizerSections(s.qRatedNeed, 500);
  assert.deepEqual([calc.n, calc.beyond], [31, true]);
  assert.deepEqual([sizer.n, sizer.beyond], [31, true]);
});

test("B02: just below / at / above the 30-section boundary (JDGZ4 @ 500 mm, 104.667 W/section)", () => {
  // 30 × 104.667 = 3,140 W exactly → 30 sections, still one radiator.
  for (const [q, n, beyond] of [[3130, 30, false], [3140, 30, false], [3141, 31, true], [3150, 31, true], [3036, 30, false], [3035, 29, false]] as const) {
    const calc = calcSections(q, 500);
    const sizer = sizerSections(q, 500);
    assert.deepEqual([calc.n, calc.beyond], [n, beyond], `calculator ${q} W`);
    assert.deepEqual([sizer.n, sizer.beyond], [n, beyond], `sizer ${q} W`);
  }
});
