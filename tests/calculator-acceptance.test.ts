// Calculator acceptance cases (店小二 / owner, 2026-12-16): v1.3 single-unit
// rule + v1.2 "one snapshot" recompute.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSizing, recommendPanels, pickPanel, surplusPct, designerRec, towelRec } from "../lib/sizing.ts";
import { panelSizes } from "../lib/panelSizes.ts";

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

test("55 °C, slot 600×1000: 33K 600×1000 2,285, short 2,905", () => {
  const q = need(55);
  assert.equal(q, 5190);
  const [first] = recommendPanels(panelSizes, q, 600, 1000);
  assert.equal(first.slug, "jd-33k");
  assert.equal(first.pick.size.q, 2285);
  assert.equal(first.pick.enough, false);
  assert.equal(q - first.pick.size.q, 2905);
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
