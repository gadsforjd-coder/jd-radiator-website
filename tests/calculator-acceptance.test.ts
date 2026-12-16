// Calculator v1.0 acceptance cases (店小二 spec, 2026-12-16).
// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSizing, recommendPanels, maxBodyHeight, maxBodyLength } from "../lib/sizing.ts";
import { panelSizes } from "../lib/panelSizes.ts";

// Room 5×4×2.7, living, average insulation, Russia (1.1), independent,
// sill height 770 (body ≤ 600), slot width 1000.
const need = (supply: number) =>
  computeSizing({ length: 5, width: 4, height: 2.7, room: "living", insulation: "average", climateFactor: 1.1, supplyTemp: supply }).qRatedNeed;
const rec = (supply: number, positions: number) =>
  recommendPanels(panelSizes, need(supply), maxBodyHeight(770), maxBodyLength(1000), positions);
const label = (p: { slug: string; plan: { size: { h: number; l: number }; units: number; total: number } }) =>
  `${p.slug} ${p.plan.size.h}x${p.plan.size.l} x${p.plan.units} = ${p.plan.total}`;

test("max body height = sill − 170", () => assert.equal(maxBodyHeight(770), 600));

test("75 °C / 1 position → short", () => {
  assert.equal(need(75), 2670);
  const r = rec(75, 1);
  assert.equal(r.plans.length, 0);
  assert.deepEqual(r.shortfall, { max: 2286, gap: 384 }); // 33K 600×500 ×2 side by side
});

test("75 °C / 2 positions → 22K 500×1000 ×2, 33K 600×600 ×2 as alternative", () => {
  const r = rec(75, 2);
  assert.equal(r.shortfall, null);
  assert.equal(label(r.plans[0]), "jd-22k 500x1000 x2 = 2796");
  assert.deepEqual(r.plans[0].plan.perPos, [1, 1]);
  const k33 = r.plans.find((p) => p.slug === "jd-33k")!;
  assert.equal(label(k33), "jd-33k 600x600 x2 = 2742");
});

test("55 °C / 2 positions → short", () => {
  assert.equal(need(55), 5190);
  const r = rec(55, 2);
  assert.equal(r.plans.length, 0);
  assert.ok(r.shortfall && r.shortfall.gap > 0);
});

test("55 °C / 3 positions → 33K 500×900 ×3 = 5349", () => {
  const r = rec(55, 3);
  assert.equal(label(r.plans[0]), "jd-33k 500x900 x3 = 5349");
  assert.deepEqual(r.plans[0].plan.perPos, [1, 1, 1]);
});

test("45 °C / 3 positions → short", () => {
  assert.equal(need(45), 8790);
  const r = rec(45, 3);
  assert.equal(r.plans.length, 0);
  assert.deepEqual(r.shortfall, { max: 6858, gap: 1932 }); // 33K 600×500 ×2 per position ×3
});

test("units spread evenly: 3 over 2 → [2, 1]", async () => {
  const { spreadUnits } = await import("../lib/sizing.ts");
  assert.deepEqual(spreadUnits(3, 2), [2, 1]);
});
