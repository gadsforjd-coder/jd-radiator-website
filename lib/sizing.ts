// Shared radiator-sizing algorithm (pure functions, no React).
// Used by both the standalone calculator (app/[lang]/calculator) and the
// per-product room-sizing widget (ProductSizer). Keep the formula here only —
// duplicating it would let the two surfaces drift apart.

export type RoomType = "living" | "bedroom" | "bathroom" | "kitchen" | "office";
export type Insulation = "good" | "average" | "poor";
export type Heating = "central" | "independent";

// W per m³ by insulation quality (hydronic radiator rule of thumb; the room-type
// factor and pessimistic rounding fold in a small safety margin).
export const INSULATION_COEFF: Record<Insulation, number> = { good: 35, average: 45, poor: 55 };
export const ROOM_FACTOR: Record<RoomType, number> = { living: 1.0, bedroom: 0.9, bathroom: 1.3, kitchen: 0.85, office: 1.0 };

// EN442 rated ΔT and the emitter exponent used in the ΔT correction.
export const DELTA_RATED = 50;
export const EMITTER_EXPONENT = 1.3;

// Preset flow temperatures (°C); "custom" reveals a clamped numeric input.
// Shown as supply / return (return = supply − 10, same as the ΔT model below);
// 45 / 35 is the heat-pump preset.
export const SUPPLY_PRESETS = [95, 80, 75, 70, 60, 55, 45] as const;
export const HEAT_PUMP_SUPPLY = 45;
// The rated basis: flow 75 °C (return modelled as flow − 10) → ΔT50, factor 1.
// Option lists label this preset "(ΔT50)".
export const RATED_SUPPLY = DELTA_RATED + 25;
// Default flow temperature when the user leaves it blank: supply 75 / return 60
// (the standard 75/60 design condition). The ΔT correction below models return
// as supply−10, so at 75 °C this lands on the EN442 rating basis (ΔT50, F≈1.0).
export const SUPPLY_DEFAULT: Record<Heating, number> = { central: 75, independent: 75 };

export const round10 = (n: number) => Math.round(n / 10) * 10;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface SizingInput {
  length: number;
  width: number;
  height: number;
  room: RoomType;
  insulation: Insulation;
  climateFactor: number; // caller passes the selected country's factor (or 1.00)
  supplyTemp: number; // raw flow temperature, °C (clamped inside)
}

export interface SizingResult {
  volume: number; // m³
  qRoom: number; // room heat load, W (rounded to 10)
  supply: number; // clamped flow temperature, °C
  deltaT: number; // operating ΔT, K
  F: number; // sizing factor
  qRatedNeed: number; // required rated output at EN442 ΔT50, W (rounded to 10)
}

// Core sizing computation. All rounding/clamping matches the calculator v2.
export function computeSizing(input: SizingInput): SizingResult {
  const { length, width, height, room, insulation, climateFactor, supplyTemp } = input;

  const volume = length * width * height;
  const qRoom = round10(volume * INSULATION_COEFF[insulation] * ROOM_FACTOR[room] * climateFactor);

  return { volume, ...ratedFromLoad(qRoom, supplyTemp) };
}

// ΔT correction: return assumed 10°C below flow, room 20°C → mean water − room.
// F = (ΔT50 / ΔT)^n with the uniform exponent n = 1.3 (per-model tested
// exponents replace it once the technical department supplies them).
export function deltaCorrection(supplyTemp: number): { supply: number; deltaT: number; F: number } {
  const supply = clamp(supplyTemp, 45, 95);
  const deltaT = supply - 25;
  return { supply, deltaT, F: Math.pow(DELTA_RATED / deltaT, EMITTER_EXPONENT) };
}

// Room heat load (W, at the operating flow temperature) → required EN442 ΔT50
// rated output.
function ratedFromLoad(qRoom: number, supplyTemp: number): Omit<SizingResult, "volume"> {
  const { supply, deltaT, F } = deltaCorrection(supplyTemp);
  return { qRoom, supply, deltaT, F, qRatedNeed: round10(qRoom * F) };
}

// Calculator P1 "I already know the watts" (owner 2026-12-16): the buyer gives
// the room heat load directly (from a heat-loss calc / HVAC design), skipping
// the room estimate. Same ΔT correction and the same single-unit pick rules.
export type SizingMode = "room" | "watts";
export const KNOWN_WATTS_MIN = 100;
export const KNOWN_WATTS_MAX = 20000;
export function computeFromWatts(watts: number, supplyTemp: number): SizingResult {
  return { volume: 0, ...ratedFromLoad(Math.round(watts), supplyTemp) };
}

// Column / bimetal: the most sections we will quote as ONE radiator group.
// Above this the need is beyond a single radiator — no count is shown; the
// buyer is told to split it over several radiators or contact sales.
// 临时值·待技术部确认; later switch to install-width based check when
// per-section width data exists.
export const MAX_SECTIONS_PER_RADIATOR = 30;
export const sectionsBeyondSingle = (n: number) => n > MAX_SECTIONS_PER_RADIATOR;

// Audit B02 (12-16): ONE section-count rule for the standalone calculator and
// the product-page sizer. The count comes from the UNROUNDED per-section output
// (e.g. JDGZ4 at 500 mm = 104.667 W → 3150 W needs 31 sections, not 30 from a
// pre-rounded 105 W); round the per-section figure only for display. The tiny
// epsilon keeps an exact multiple (float noise like 30.0000000001) at 30.
export interface SectionsPlan { n: number; perSection: number; beyond: boolean }
export function sectionsFor(qNeed: number, perSection: number): SectionsPlan {
  const n = Math.max(1, Math.ceil(qNeed / perSection - 1e-9));
  return { n, perSection, beyond: sectionsBeyondSingle(n) };
}

// Calculator P1 dynamic size table: EN442 ΔT50 rated output → output at the
// chosen flow temperature, Φ = Φ50 × (ΔT/50)^n. n = the model's tested
// exponent (else 1.3). When the row declares its ΔT30 output (DoP), n is
// derived from the ΔT50/ΔT30 pair and ΔT30 returns the declared value, so the
// 55/45 °C column matches the spec row's ΔT30 figures exactly.
// UNROUNDED — audit B01 (12-16): the recommendation compares this exact value
// with the load; only the displayed figure is rounded (outputAtSupply).
export function outputAtSupplyExact(qRated: number, supplyTemp: number, n: number = EMITTER_EXPONENT, q30?: number): number {
  const { deltaT } = deltaCorrection(supplyTemp);
  if (deltaT === DELTA_RATED) return qRated;
  if (q30) {
    if (deltaT === 30) return q30;
    n = Math.log(qRated / q30) / Math.log(DELTA_RATED / 30);
  }
  return qRated * Math.pow(deltaT / DELTA_RATED, n);
}
// Displayed (rounded) value — the size table and the recommendation cards.
export function outputAtSupply(qRated: number, supplyTemp: number, n: number = EMITTER_EXPONENT, q30?: number): number {
  return Math.round(outputAtSupplyExact(qRated, supplyTemp, n, q30));
}

// Parse a spec heatRange string into { min, max, perSection }.
// Whole-unit: "449–1476 W"; per-section: "Per section: 50–120 W".
export function parseRange(heatRange: string): { min: number; max: number; perSection: boolean } {
  const perSection = /per section/i.test(heatRange);
  const m = heatRange.match(/(\d+)\D+?(\d+)/);
  const min = m ? +m[1] : 0;
  const max = m ? +m[2] : 0;
  return { min, max, perSection };
}

// Parse "300 / 500 / 600 mm" → [300, 500, 600] (ascending, mm).
export function parseHeights(heights: string): number[] {
  return (heights.match(/\d+/g) || []).map(Number).sort((a, b) => a - b);
}

// Linear interpolation of output across a product's height range: min output at
// the shortest listed height, max at the tallest. For column / bimetal this is
// per-section watts; for designer / towel it is whole-unit watts.
export function outputAtHeight(h: number, heightList: number[], min: number, max: number): number {
  if (heightList.length === 0) return max;
  const hMin = heightList[0];
  const hMax = heightList[heightList.length - 1];
  if (hMax === hMin) return max;
  return clamp(min + ((h - hMin) / (hMax - hMin)) * (max - min), min, max);
}

// ── Butt-welded designer picks (real SD / DD data) ───────────────────────────
// Welded designer radiators ship as SD (single row of tubes = "one rod") or DD
// (double row = "two rods counted as one unit"). Each concrete SKU — config ×
// height × 柱数(pipes) → rated watts — comes straight from the official catalog
// (lib/heatTable.ts), so we recommend a real orderable size, never an estimate.
export type DesignerConfig = "SD" | "DD";
export interface DesignerHeatRow {
  cfg: DesignerConfig;
  h: number; // height, mm
  w: number; // unit width, mm
  d: number; // depth, mm
  pipes: number; // 柱数
  watt: number; // rated output @ EN442 ΔT50, W
}
export interface DesignerPick extends DesignerHeatRow {
  enough: boolean; // one unit covers the need
}

// Calculator v1.3 (owner 2026-12-16): we only ever recommend ONE unit. If a
// single size inside the install slot covers the need → the one with the
// smallest output that does (SD before DD on ties, then narrower). Otherwise →
// the largest single size in the slot, flagged enough:false; how many units and
// where they go is the installer's call — we never give a count or a total.
// null only when nothing fits the slot.
export function designerRec(rows: DesignerHeatRow[], qNeed: number, installH: number, installW: number): DesignerPick | null {
  const pool = rows.filter((r) => fitsInstall(r.h, r.w, installH, installW));
  if (pool.length === 0) return null;
  const singles = pool
    .filter((r) => r.watt >= qNeed)
    .sort((a, b) => a.watt - b.watt || (a.cfg === b.cfg ? a.w - b.w : a.cfg === "SD" ? -1 : 1));
  if (singles.length) return { ...singles[0], enough: true };
  return { ...largest(pool), enough: false };
}

// Audit B06 (鲁总 12-16): the product intro (lib/products.ts heights) stays
// authoritative, and the catalog heat table is NOT padded. For listed heights
// that fit the slot but have no heat-table row and are taller than every
// tabled height that fits, we say "contact sales for this height's output"
// instead of "no suitable size". Models whose listed heights all have rows get
// [] → logic unchanged. Shared by the product-page sizer and the calculator.
export function untabledHeightsInSlot(rows: { h: number }[], heightList: number[], installH: number): number[] {
  const fits = (h: number) => installH <= 0 || h <= installH;
  const tabled = new Set(rows.map((r) => r.h));
  const topTabled = Math.max(0, ...rows.filter((r) => fits(r.h)).map((r) => r.h));
  return heightList.filter((h) => fits(h) && !tabled.has(h) && h > topTabled);
}

// ── Towel rails with per-size passport data (lib/heatTable TOWEL_TABLE) ──────
export interface TowelSizeRow {
  h: number; // height, mm
  w: number; // width, mm
  d: number; // depth, mm
  bars: number; // crossbars
  watt: number; // rated output @ ΔT50, W
}
export interface TowelPick extends TowelSizeRow {
  enough: boolean;
}

// Same rule as designerRec (v1.3): smallest single size covering demand
// (narrower wins ties), else the largest single size in the slot.
export function towelRec(rows: TowelSizeRow[], qNeed: number, installH: number, installW: number): TowelPick | null {
  const pool = rows.filter((r) => fitsInstall(r.h, r.w, installH, installW));
  if (pool.length === 0) return null;
  const singles = pool.filter((r) => r.watt >= qNeed).sort((a, b) => a.watt - b.watt || a.w - b.w);
  if (singles.length) return { ...singles[0], enough: true };
  return { ...largest(pool), enough: false };
}

// Highest-output row (narrower on ties).
function largest<T extends { w: number; watt: number }>(pool: T[]): T {
  return [...pool].sort((a, b) => b.watt - a.watt || a.w - b.w)[0];
}

// A unit of height h × width w (mm) fits the install slot. A slot dimension
// ≤ 0 means "no constraint given"; an unknown unit width (undefined) passes.
export function fitsInstall(h: number, w: number | undefined, installH: number, installW: number): boolean {
  return (installH <= 0 || h <= installH) && (installW <= 0 || w === undefined || w <= installW);
}

// Tallest listed height that fits the slot (mm), or undefined if none does.
export function tallestFittingHeight(heightList: number[], installH: number): number | undefined {
  const fit = heightList.filter((h) => installH <= 0 || h <= installH);
  return fit.length ? fit[fit.length - 1] : undefined;
}

// Primary radiator family to push, per heating method + room. Central heating
// runs open/semi-open with dirtier water → column / bimetal resist corrosion and
// clean up easily; independent (closed, clean) systems suit fast, cost-effective
// panels; bathrooms always get a towel rail. Returns the ordered categories.
export type Category = "designer" | "column" | "towel" | "bimetal" | "panel";
export function primaryCategory(heating: Heating, room: RoomType): Category {
  if (room === "bathroom") return "towel";
  return heating === "central" ? "column" : "panel";
}

// Surplus of a total over the need, as a whole percent (2796 vs 2670 → 5).
export const surplusPct = (total: number, need: number) => (need > 0 ? Math.round(((total - need) / need) * 100) : 0);

// ── Panel pick: ONE concrete size (calculator v1.3, owner 2026-12-16) ───────
// The install height × width the buyer enters filters which single sizes fit.
// If one size covers the need we recommend it; if not, we show the largest size
// that fits and how far short it is — no unit count, no total: how many and
// where is the installer's call on site.
//
// Audit B01 (12-16): panels are compared at the ACTUAL water temperature —
// each row's UNROUNDED output at the flow temperature (model exponent; 22K rows
// use their declared ΔT30 pair, exactly like the size table) against the room
// heat load (qRoom), not the rated row output against a rated need converted
// with the uniform 1.3. So the recommendation and the size table always agree.
export interface PanelSizeRow { h: number; l: number; d: number; w?: number; q: number; q30?: number }
export interface PanelPick<S extends PanelSizeRow = PanelSizeRow> {
  size: S;
  out: number; // unrounded output at the flow temperature, W
  enough: boolean; // out ≥ load
}

// Best single size for ONE panel model (h ≤ maxH, l ≤ maxL; ≤0 = no limit).
// qLoad = heat load at the operating temperature (SizingResult.qRoom);
// supplyTemp/n = flow temperature and the model's exponent (defaults: rated
// ΔT50, where out = q). Enough: smallest surplus → shorter length. Not enough:
// largest output → shorter length. null only when no size fits the slot.
export function pickPanel<S extends PanelSizeRow>(sizes: S[], qLoad: number, maxH: number, maxL: number, supplyTemp: number = RATED_SUPPLY, n?: number): PanelPick<S> | null {
  const pool = sizes
    .filter((s) => fitsInstall(s.h, s.l, maxH, maxL) && s.q > 0)
    .map((size) => ({ size, out: outputAtSupplyExact(size.q, supplyTemp, n, size.q30) }));
  if (pool.length === 0) return null;
  const ok = pool.filter((p) => p.out >= qLoad).sort((a, b) => a.out - b.out || a.size.l - b.size.l);
  if (ok.length) return { ...ok[0], enough: true };
  const best = [...pool].sort((a, b) => b.out - a.out || a.size.l - b.size.l)[0];
  return { ...best, enough: false };
}

// Owner priority for independent heating (2026-07-11): 22K → 21K → 33K;
// 11K is never auto-recommended.
export const PANEL_PREF = ["jd-22k", "jd-21k", "jd-33k"] as const;

// Rank the preferred panel models: models whose single size covers the need
// come first, in owner priority 22K > 21K > 33K (surplus NOT compared across
// models); then models that fall short, largest single output first (so when
// nothing is enough the lead card is the biggest size that fits, e.g. 33K).
// Empty when no size of any model fits the slot. exponents = PANEL_EXPONENT
// (passed in so this module stays import-free).
export function recommendPanels<S extends PanelSizeRow>(sizesBySlug: Record<string, S[]>, qLoad: number, maxH: number, maxL: number, supplyTemp: number = RATED_SUPPLY, exponents: Record<string, number> = {}): { slug: string; pick: PanelPick<S> }[] {
  return PANEL_PREF.flatMap((slug, rank) => {
    const pick = pickPanel(sizesBySlug[slug] ?? [], qLoad, maxH, maxL, supplyTemp, exponents[slug]);
    return pick ? [{ slug, pick, rank }] : [];
  })
    .sort((a, b) =>
      a.pick.enough !== b.pick.enough ? (a.pick.enough ? -1 : 1)
      : a.pick.enough ? a.rank - b.rank
      : b.pick.out - a.pick.out || a.rank - b.rank,
    )
    .map(({ slug, pick }) => ({ slug, pick }));
}
