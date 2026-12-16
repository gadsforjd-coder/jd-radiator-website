// Calculator v1.1 acceptance cases (店小二 / owner, 2026-12-16).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSizing, recommendPanels, planPanels, surplusPct, designerRec } from "../lib/sizing.ts";
import { panelSizes } from "../lib/panelSizes.ts";

// Room 5×4×2.7, living, average insulation, Russia (1.1), independent,
// install space 600 (H) × 1000 (W) — filters single sizes only.
const need = (supply: number) =>
  computeSizing({ length: 5, width: 4, height: 2.7, room: "living", insulation: "average", climateFactor: 1.1, supplyTemp: supply }).qRatedNeed;
const labels = (supply: number) =>
  recommendPanels(panelSizes, need(supply), 600, 1000).map(
    ({ slug, plan: p }) => `${slug} ${p.size.h}x${p.size.l} x${p.units} = ${p.total}`,
  );

test("75 °C: 22K 500×1000 ×2 first, then 33K, 21K", () => {
  assert.equal(need(75), 2670);
  // equal unit counts (2) → 22K before 33K; 21K needs 3 → last
  assert.deepEqual(labels(75), ["jd-22k 500x1000 x2 = 2796", "jd-33k 600x600 x2 = 2742", "jd-21k 400x1000 x3 = 2721"]);
  assert.equal(surplusPct(2796, 2670), 5);
});

test("55 °C: 33K 500×900 ×3 first", () => {
  assert.equal(need(55), 5190);
  assert.deepEqual(labels(55), ["jd-33k 500x900 x3 = 5349", "jd-22k 500x1000 x4 = 5592", "jd-21k 500x1000 x5 = 5455"]);
  assert.equal(surplusPct(5349, 5190), 3);
});

test("45 °C: 33K 600×1000 ×4 first", () => {
  assert.equal(need(45), 8790);
  assert.deepEqual(labels(45), ["jd-33k 600x1000 x4 = 9140", "jd-22k 600x1000 x6 = 9684", "jd-21k 600x1000 x7 = 8855"]);
  assert.equal(surplusPct(9140, 8790), 4);
});

test("no single size fits the slot → no plan (the only 'does not fit' case)", () => {
  assert.deepEqual(recommendPanels(panelSizes, 1000, 250, 1000), []);
  assert.equal(planPanels(panelSizes["jd-22k"], 1000, 600, 250), null);
});

test("multi-unit designer pick ignores N × width vs slot width", () => {
  const rows = [{ cfg: "SD" as const, h: 600, w: 500, d: 60, pipes: 10, watt: 800 }];
  const pick = designerRec(rows, 2000, 600, 600);
  assert.equal(pick?.units, 3);
  assert.equal(pick?.total, 2400);
});
