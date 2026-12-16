"use client";

import { useState, useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { products, categoryLabels, type Product } from "@/lib/products";
import { OTHER_FACTOR, countryName, type Country } from "@/lib/countries";
import {
  INSULATION_COEFF,
  ROOM_FACTOR,
  SUPPLY_PRESETS,
  SUPPLY_DEFAULT,
  computeSizing,
  computeFromWatts,
  KNOWN_WATTS_MIN,
  KNOWN_WATTS_MAX,
  type SizingMode,
  parseRange,
  parseHeights,
  primaryCategory,
  outputAtHeight,
  tallestFittingHeight,
  pickPanel,
  recommendPanels,
  designerRec,
  untabledHeightsInSlot,
  towelRec,
  surplusPct,
  sectionsFor,
  HEAT_PUMP_SUPPLY,
  RATED_SUPPLY,
  type RoomType,
  type Insulation,
  type Heating,
  type Category,
} from "@/lib/sizing";
import { panelSizes, PANEL_EXPONENT } from "@/lib/panelSizes";
import { HEAT_TABLE, TOWEL_TABLE } from "@/lib/heatTable";
import CountryPicker from "@/components/CountryPicker";
import SizingModeSwitch, { trackSizingModeEntry } from "@/components/SizingModeSwitch";

// The dictionary sections arrive as props from the server page (page.tsx), so
// the first HTML already has the h1/intro/form (audit F4-P1-12) and the five
// full dictionaries are no longer bundled into this client chunk (F4-P1-13).
export type CalculatorDict = {
  calculator: Record<string, string>;
  products: { sectionHeight: string };
};

// Climate factor comes from the selected country object (lib/countries.ts);
// no country selected or "Other" → OTHER_FACTOR (1.00).
// Sizing constants, presets and the core formula live in lib/sizing.ts so the
// standalone calculator and the per-product widget stay in lockstep.

type Ranked = Product & { min: number; max: number; perSection: boolean; heightList: number[] };
const RANKED: Ranked[] = products.map((p) => ({ ...p, ...parseRange(p.specs.heatRange), heightList: parseHeights(p.specs.heights) }));

// One recommendation card per model (calculator v1.1, owner 2026-12-16).
// The install height × width only filters which SINGLE sizes fit; when one unit
// is not enough we give the unit count by heat load — placement is the
// installer's call, never checked or claimed here.
//  plan     → a concrete size × N units (panels via lib/panelSizes, welded
//             designer via HEAT_TABLE, towel rails via TOWEL_TABLE)
//  sections → column / bimetal sold per section: ≈ N sections at the tallest
//             listed height that fits (section width not in the data)
//  range    → no per-size data: the series range up to the tallest fitting height
//  plan.exact / plan.need: the unit's unrounded output and the need it is
//             compared with. Panels (audit B01): output at the actual flow
//             temperature vs the room load, same basis as the size table;
//             designer / towel: rated output vs rated need.
type Card =
  | { kind: "plan"; h: number; l: number; d: number; unit: number; exact: number; need: number; atSupply: boolean; enough: boolean; askHeights?: number[] }
  | { kind: "ask"; heights: number[] } // audit B06: listed height(s) fit the slot but have no catalog data → contact sales for output
  | { kind: "sections"; n: number; h?: number; perSection: number; beyond: boolean } // beyond: n > MAX_SECTIONS_PER_RADIATOR → no count shown
  | { kind: "range"; min: number; max: number };
type Rec = { p: Ranked; card: Card };
type Slot = { installH: number; installW: number };
// q = rated need (EN442 ΔT50); load + supply = room load at the actual flow
// temperature (panels are compared on that basis, audit B01).
type Need = { q: number; load: number; supply: number };

function cardFor(p: Ranked, need: Need, slot: Slot): Card | null {
  const { installH, installW } = slot;
  const { q } = need;
  const sizes = panelSizes[p.slug];
  if (p.category === "panel" && sizes?.length) {
    const pk = pickPanel(sizes, need.load, installH, installW, need.supply, PANEL_EXPONENT[p.slug]);
    return pk ? { kind: "plan", h: pk.size.h, l: pk.size.l, d: pk.size.d, unit: Math.round(pk.out), exact: pk.out, need: need.load, atSupply: pk.out !== pk.size.q, enough: pk.enough } : null;
  }
  const designer = p.category === "designer" ? HEAT_TABLE[p.slug] : undefined;
  if (designer?.length) {
    const r = designerRec(designer, q, installH, installW);
    const ask = untabledHeightsInSlot(designer, p.heightList, installH);
    if (!r) return ask.length ? { kind: "ask", heights: ask } : null;
    return { kind: "plan", h: r.h, l: r.w, d: r.d, unit: r.watt, exact: r.watt, need: q, atSupply: false, enough: r.enough, askHeights: ask };
  }
  const towel = p.category === "towel" ? TOWEL_TABLE[p.slug] : undefined;
  if (towel?.length) {
    const r = towelRec(towel, q, installH, installW);
    return r ? { kind: "plan", h: r.h, l: r.w, d: r.d, unit: r.watt, exact: r.watt, need: q, atSupply: false, enough: r.enough } : null;
  }
  if (p.heightList.length === 0) {
    return p.perSection ? sectionsCard(q, p.max) : { kind: "range", min: p.min, max: p.max };
  }
  const h = tallestFittingHeight(p.heightList, installH);
  if (h === undefined) return null;
  // Unrounded per-section output: the count must not come from a pre-rounded
  // figure (audit B02) — same lib rule as the product-page sizer.
  const atH = outputAtHeight(h, p.heightList, p.min, p.max);
  return p.perSection ? sectionsCard(q, atH, h) : { kind: "range", min: p.min, max: Math.round(atH) };
}

function sectionsCard(q: number, perSection: number, h?: number): Card {
  return { kind: "sections", h, ...sectionsFor(q, perSection) };
}

// Rank key inside one family (v1.3): a single unit that covers the need first,
// least oversizing; otherwise the biggest single output first.
const rankKey = (c: Card, q: number): [number, number] =>
  c.kind === "ask" ? [2, 0]
  : c.kind === "plan" ? (c.enough ? [0, c.unit] : [1, -c.unit])
  : c.kind === "sections" ? (c.beyond ? [1, -c.perSection] : [0, c.n * c.perSection])
  : c.max >= q ? [0, c.max] : [1, -c.max];

function bestOf(cat: Category, need: Need, slot: Slot): Rec | undefined {
  const q = need.q;
  const recs = RANKED.filter((p) => p.category === cat).flatMap((p) => {
    const card = cardFor(p, need, slot);
    return card ? [{ p, card }] : [];
  });
  return recs.sort((a, b) => {
    const [ua, ta] = rankKey(a.card, q), [ub, tb] = rankKey(b.card, q);
    return ua - ub || ta - tb;
  })[0];
}

function recommend(need: Need, room: RoomType, heating: Heating, slot: Slot) {
  // Panels: 22K / 21K / 33K each with its best single size; enough-first in
  // owner priority 22K > 21K > 33K, then short ones largest first
  // (lib/sizing recommendPanels). 11K never auto.
  const panels: Rec[] = recommendPanels(panelSizes, need.load, slot.installH, slot.installW, need.supply, PANEL_EXPONENT).flatMap(({ slug }) => {
    const p = RANKED.find((r) => r.slug === slug);
    const card = p && cardFor(p, need, slot);
    return p && card ? [{ p, card }] : [];
  });
  const primaryCat = primaryCategory(heating, room);
  const designer = bestOf("designer", need, slot);
  const column = bestOf("column", need, slot);
  const bimetal = bestOf("bimetal", need, slot);
  const towel = bestOf("towel", need, slot);
  const primary = primaryCat === "panel" ? panels[0] : primaryCat === "column" ? column : primaryCat === "towel" ? towel : bestOf(primaryCat, need, slot);
  // Alternatives by context: independent → the other panel types then a welded
  // designer; central → designer, preferred panel, bimetal; bathroom → preferred
  // panel, column, designer.
  const order =
    room === "bathroom" ? [panels[0], column, designer]
    : heating === "central" ? [designer, panels[0], bimetal]
    : [...panels, designer];
  const alts: Rec[] = [];
  for (const c of order) {
    if (c && c.p.slug !== primary?.p.slug && !alts.some((a) => a.p.slug === c.p.slug)) alts.push(c);
  }
  return { primary, primaryCat, alts: alts.slice(0, 3) };
}

type CalcResult = {
  volume: number;
  roomLoad: number; // Q_room, W
  ratedNeed: number; // Q_ratedNeed, W (used to match products rated at ΔT50)
  supply: number; // clamped flow temperature, °C
  deltaT: number; // operating ΔT, K
  factor: number; // sizing factor F
};

export default function CalculatorClient({ locale, d }: { locale: Locale; d: CalculatorDict }) {
  // Calculator P1: "I already know the watts" mode (?mode=watts deep link).
  const [mode, setMode] = useState<SizingMode>("room");
  const [knownWatts, setKnownWatts] = useState("");
  const knownWattsRef = useRef<HTMLInputElement>(null);
  // Dimensions stored as raw strings so inputs can be cleared / free of leading zeros.
  const [length, setLength] = useState("5");
  const [width, setWidth] = useState("4");
  const [height, setHeight] = useState("2.7");
  // Install-position clearance (mm) — required; constrains which heights fit.
  const [installH, setInstallH] = useState("");
  const [installW, setInstallW] = useState("");
  const [room, setRoom] = useState<RoomType>("living");
  const [insulation, setInsulation] = useState<Insulation>("average");
  // Heating method is required with no default → force an explicit choice.
  const [heating, setHeating] = useState<Heating | "">("");
  // Selected country object (null = "Other" / none). The searchable combobox
  // lives in the shared CountryPicker component.
  const [country, setCountry] = useState<Country | null>(null);
  const [supplyPreset, setSupplyPreset] = useState<string>(String(SUPPLY_DEFAULT.central));
  const [supplyCustom, setSupplyCustom] = useState("");
  // Set true once the user presses Calculate → reveals red highlights on any
  // still-empty required field (we don't disable the button, we guide instead).
  const [submitted, setSubmitted] = useState(false);
  const lengthRef = useRef<HTMLInputElement>(null);
  const widthRef = useRef<HTMLInputElement>(null);
  const heightRef = useRef<HTMLInputElement>(null);
  const installHRef = useRef<HTMLInputElement>(null);
  const installWRef = useRef<HTMLInputElement>(null);
  const heatingRef = useRef<HTMLSelectElement>(null);
  const supplyCustomRef = useRef<HTMLInputElement>(null);

  // ?mode=watts deep link: open in watts mode and log sizing_mode once (no
  // click happens, so the declarative event would never fire).
  useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "watts") {
      setMode("watts");
      trackSizingModeEntry("watts", "calculator");
    }
  }, []);

  const t = d.calculator;

  // Keep ?mode=watts in the address bar in step with the switch, so the
  // language switcher (and a copied link) keeps the chosen mode (audit B04).
  function syncModeToUrl(m: SizingMode) {
    try {
      const url = new URL(window.location.href);
      if (m === "watts") url.searchParams.set("mode", "watts");
      else url.searchParams.delete("mode");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    } catch {}
  }
  const cat = categoryLabels[locale] ?? categoryLabels.en;

  // Switching heating method resets the flow temperature to its default.
  function changeHeating(h: Heating | "") {
    setHeating(h);
    if (h) setSupplyPreset(String(SUPPLY_DEFAULT[h]));
    setSupplyCustom("");
  }

  function reset() {
    setKnownWatts("");
    setLength("");
    setWidth("");
    setHeight("");
    setInstallH("");
    setInstallW("");
    setRoom("living");
    setInsulation("average");
    setHeating("");
    setCountry(null);
    setSupplyPreset(String(SUPPLY_DEFAULT.central));
    setSupplyCustom("");
    setSubmitted(false);
  }

  // The climate factor in force (selected country, or fallback).
  const climateFactor = country ? country.factor : OTHER_FACTOR;

  const isCustomSupply = supplyPreset === "custom";
  const posNum = (s: string) => {
    const n = parseFloat(s);
    return Number.isFinite(n) && n > 0;
  };
  // Required-field errors — only shown after a Calculate attempt (submitted).
  const errLength = submitted && !posNum(length);
  const errWidth = submitted && !posNum(width);
  const errHeight = submitted && !posNum(height);
  const errInstallH = submitted && !posNum(installH);
  const errInstallW = submitted && !posNum(installW);
  const errHeating = submitted && heating === "";

  // Custom flow temperature must be a number in 45–95 °C when "custom" is chosen.
  const supplyCustomNum = parseFloat(supplyCustom);
  const badSupply = isCustomSupply && !(Number.isFinite(supplyCustomNum) && supplyCustomNum >= 45 && supplyCustomNum <= 95);
  const errSupply = submitted && badSupply;
  const isWatts = mode === "watts";
  const knownWattsNum = parseFloat(knownWatts);
  const badKnownWatts = !(Number.isFinite(knownWattsNum) && knownWattsNum >= KNOWN_WATTS_MIN && knownWattsNum <= KNOWN_WATTS_MAX);
  const errKnownWatts = submitted && badKnownWatts;
  // Watts mode skips the room estimate (dims / insulation / country); heating
  // method (required) and room type still steer which family is recommended.
  const requiredChecks: [boolean, React.RefObject<HTMLInputElement | HTMLSelectElement | null>][] = [
    ...(isWatts
      ? ([[badKnownWatts, knownWattsRef]] as [boolean, React.RefObject<HTMLInputElement | null>][])
      : ([
          [!posNum(length), lengthRef],
          [!posNum(width), widthRef],
          [!posNum(height), heightRef],
        ] as [boolean, React.RefObject<HTMLInputElement | null>][])),
    [!posNum(installH), installHRef],
    [!posNum(installW), installWRef],
    [heating === "", heatingRef],
    [badSupply, supplyCustomRef],
  ];
  const complete = requiredChecks.every(([bad]) => !bad);

  // v1.2 (owner 12-16): once Calculate has been pressed, the whole result area
  // is DERIVED from the current inputs on every render — load, rated need, the
  // "how it's calculated" list and the recommendation all read one snapshot, so
  // they can never mix old and new parameters. Incomplete inputs → no result.
  function calculate() {
    setSubmitted(true);
    // Guide the buyer to the first empty required field instead of failing silently.
    const firstBad = requiredChecks.find(([bad]) => bad);
    if (firstBad) {
      const el = firstBad[1].current;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
    }
  }

  const snap =
    submitted && complete
      ? {
          room,
          insulation,
          heating: heating as Heating,
          climateFactor,
          slot: { installH: parseFloat(installH), installW: parseFloat(installW) },
          supplyTemp: isCustomSupply ? supplyCustomNum : parseFloat(supplyPreset),
        }
      : null;
  const result: CalcResult | null = snap
    ? (() => {
        const s = isWatts ? computeFromWatts(knownWattsNum, snap.supplyTemp) : computeSizing({ length: parseFloat(length), width: parseFloat(width), height: parseFloat(height), room: snap.room, insulation: snap.insulation, climateFactor: snap.climateFactor, supplyTemp: snap.supplyTemp });
        return { volume: s.volume, roomLoad: s.qRoom, ratedNeed: s.qRatedNeed, supply: s.supply, deltaT: s.deltaT, factor: s.F };
      })()
    : null;
  const rec = snap && result ? recommend({ q: result.ratedNeed, load: result.roomLoad, supply: result.supply }, snap.room, snap.heating, snap.slot) : null;
  const fmt = (tpl: string, vars: Record<string, string | number>) =>
    tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
  const displayName = (p: Ranked) => `${p.model} · ${cat[p.category]}`;
  const W = (n: number) => `${n.toLocaleString()} ${t.watts}`;
  // Headline figure on the right of each card.
  const outputText = (c: Card) =>
    c.kind === "ask" ? t.askHeightShort
    : c.kind === "plan" ? W(c.unit)
    : c.kind === "sections" ? (c.beyond ? t.sectionsBeyondShort : c.h !== undefined ? fmt(t.sectionsEstAtHeight, { n: c.n, h: c.h }) : fmt(t.sectionsEst, { n: c.n }))
    : `${c.min.toLocaleString()}–${W(c.max)}`;
  // Plain-text plan for the inquiry message: lead model + size only (v1.3: no count).
  const planText = (r: Rec) =>
    r.card.kind === "ask"
      ? `${r.p.model} H ${r.card.heights.join(" / ")} mm`
      : r.card.kind === "plan"
      ? `${r.p.model} ${r.card.h}×${r.card.l}×${r.card.d} mm`
      : r.card.kind === "sections"
        ? (r.card.h !== undefined ? `${r.p.model} ${d.products.sectionHeight} ${r.card.h} mm` : r.p.model)
        : r.p.model;
  const isShort = (c: Card) => c.kind === "ask" || (c.kind === "plan" && !c.enough) || (c.kind === "sections" && c.beyond) || (c.kind === "range" && c.max < (result?.ratedNeed ?? 0));
  const quoteHref = (r: Rec) => `/${locale}/contact?msg=${encodeURIComponent(fmt(t.quoteMsg, { plan: planText(r), watts: result?.ratedNeed.toLocaleString() ?? "" }))}`;
  // Detail lines under the headline. "✓ covers" only when total ≥ rated need.
  function cardDetail(c: Card, primary = false) {
    const need = result?.ratedNeed ?? 0;
    if (c.kind === "ask") {
      return <p className="text-sm text-[var(--jd-orange-dark)] font-semibold mt-2">{fmt(t.askHeight, { heights: c.heights.join(" / ") })}</p>;
    }
    if (c.kind === "plan") {
      return (
        <div className="text-sm text-gray-600 mt-2 space-y-1">
          <p>{fmt(t.planSize, { h: c.h, l: c.l, d: c.d })}</p>
          {c.enough ? (
            <p className="text-green-700 font-semibold">✓ {fmt(t.planSingle, { unit: c.unit.toLocaleString(), need: c.need.toLocaleString(), pct: surplusPct(c.exact, c.need) })}</p>
          ) : primary ? (
            <p className="text-[var(--jd-orange-dark)] font-semibold">{fmt(t.planShort, { q: c.unit.toLocaleString(), need: c.need.toLocaleString(), gap: Math.ceil(c.need - c.exact).toLocaleString() })}</p>
          ) : (
            <p className="text-gray-500">{t.planMaxInSlot}</p>
          )}
          {!c.enough && c.askHeights && c.askHeights.length > 0 && (
            <p className="text-gray-600">{fmt(t.askHeight, { heights: c.askHeights.join(" / ") })}</p>
          )}
          {c.atSupply && result && (
            <p className="text-xs text-gray-500">{fmt(t.planAtTemp, { supply: result.supply, ret: result.supply - 10 })}</p>
          )}
        </div>
      );
    }
    if (c.kind === "sections") {
      if (c.beyond) return <p className="text-sm text-[var(--jd-orange-dark)] font-semibold mt-2">{t.sectionsBeyond}</p>;
      return <p className="text-sm text-gray-600 mt-2">{t.sectionsNote}</p>;
    }
    return c.max >= need ? (
      <p className="text-sm text-gray-600 mt-2">{t.rangeNote}</p>
    ) : (
      <p className="text-sm text-[var(--jd-orange-dark)] font-semibold mt-2">{fmt(t.planShort, { q: c.max.toLocaleString(), need: need.toLocaleString(), gap: (need - c.max).toLocaleString() })}</p>
    );
  }

  const roomLabel: Record<RoomType, string> = {
    living: t.roomTypeLiving,
    bedroom: t.roomTypeBedroom,
    bathroom: t.roomTypeBathroom,
    kitchen: t.roomTypeKitchen,
    office: t.roomTypeOffice,
  };
  const insulationLabel: Record<Insulation, string> = {
    good: t.insulationGood,
    average: t.insulationAverage,
    poor: t.insulationPoor,
  };
  // Readable climate label for the "how it's calculated" block: selected
  // country name in the page language, or the localized "Other" label.
  const climateLabel = country ? countryName(country, locale) : t.countryOther;

  const inputCls = "w-full p-3 border border-gray-300 rounded";
  const selectCls = "w-full p-3 border border-gray-300 rounded bg-white";
  // Required-field input class turns red once a submit reveals it's empty.
  const reqCls = (bad: boolean) => `w-full p-3 border rounded ${bad ? "border-red-500 bg-red-50" : "border-gray-300"}`;
  const reqSelCls = (bad: boolean) => `w-full p-3 border rounded bg-white ${bad ? "border-red-500 bg-red-50" : "border-gray-300"}`;
  const Req = () => <span className="text-[var(--jd-red)]"> *</span>;

  return (
    <div className="py-24 px-6 lg:px-14">
      <div className="max-w-4xl mb-14">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">{t.kicker}</p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight text-balance">{t.title}</h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 text-pretty">{t.intro}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12">
        <div className="bg-gray-50 p-8 lg:p-12 rounded-lg">
          <SizingModeSwitch mode={mode} onChange={(m) => { setMode(m); setSubmitted(false); syncModeToUrl(m); }} labels={t as { modeRoom: string; modeWatts: string }} src="calculator" />
          {isWatts ? (
            <>
              <label className="block mb-2">
                <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.knownWatts}<Req /></span>
                <input ref={knownWattsRef} type="number" min={KNOWN_WATTS_MIN} max={KNOWN_WATTS_MAX} step="10" value={knownWatts} onChange={(e) => setKnownWatts(e.target.value)} placeholder={`${KNOWN_WATTS_MIN}–${KNOWN_WATTS_MAX}`} className={reqCls(errKnownWatts)} />
              </label>
              <p className="text-xs text-gray-500 leading-relaxed mb-5">{t.knownWattsHint}</p>
            </>
          ) : (
          <>
          <div className="grid grid-cols-2 gap-5 mb-5">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomLength}<Req /></span>
              <input ref={lengthRef} type="number" min="1" max="50" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} className={reqCls(errLength)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomWidth}<Req /></span>
              <input ref={widthRef} type="number" min="1" max="50" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className={reqCls(errWidth)} />
            </label>
          </div>
          <label className="block mb-5">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomHeight}<Req /></span>
            <input ref={heightRef} type="number" min="2" max="6" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} className={reqCls(errHeight)} />
          </label>
          </>
          )}
          <div className="grid grid-cols-2 gap-5 mb-2">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.installHeight}<Req /></span>
              <input ref={installHRef} type="number" min="100" max="3000" step="10" value={installH} onChange={(e) => setInstallH(e.target.value)} className={reqCls(errInstallH)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.installWidth}<Req /></span>
              <input ref={installWRef} type="number" min="100" max="6000" step="10" value={installW} onChange={(e) => setInstallW(e.target.value)} className={reqCls(errInstallW)} />
            </label>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-5">{t.installHint}</p>
          <label className="block mb-5">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomType}</span>
            <select value={room} onChange={(e) => setRoom(e.target.value as RoomType)} className={selectCls}>
              <option value="living">{t.roomTypeLiving}</option>
              <option value="bedroom">{t.roomTypeBedroom}</option>
              <option value="bathroom">{t.roomTypeBathroom}</option>
              <option value="kitchen">{t.roomTypeKitchen}</option>
              <option value="office">{t.roomTypeOffice}</option>
            </select>
          </label>
          {!isWatts && (
          <label className="block mb-5">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.insulation}</span>
            <select value={insulation} onChange={(e) => setInsulation(e.target.value as Insulation)} className={selectCls}>
              <option value="good">{t.insulationGood}</option>
              <option value="average">{t.insulationAverage}</option>
              <option value="poor">{t.insulationPoor}</option>
            </select>
          </label>
          )}

          <label className="block mb-2">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.heatingMethod}<Req /></span>
            <select ref={heatingRef} value={heating} onChange={(e) => changeHeating(e.target.value as Heating | "")} className={reqSelCls(errHeating)}>
              <option value="" disabled>{t.heatingSelect}</option>
              <option value="central">{t.heatingCentral}</option>
              <option value="independent">{t.heatingIndependent}</option>
            </select>
          </label>
          <p className="text-xs text-gray-500 leading-relaxed mb-5">
            {heating === "central" ? t.heatingCentralDesc : heating === "independent" ? t.heatingIndependentDesc : t.heatingSelectHint}
          </p>

          {!isWatts && (
          <>
          <div className="block mb-2">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.country}</span>
            <CountryPicker value={country} onChange={setCountry} locale={locale} dict={t} className={selectCls} />
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-5">{t.countryHint}</p>
          </>
          )}

          <label className="block mb-2">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.waterTemp}</span>
            <select value={supplyPreset} onChange={(e) => setSupplyPreset(e.target.value)} className={selectCls}>
              {SUPPLY_PRESETS.map((s) => (
                <option key={s} value={String(s)}>{s} / {s - 10} °C{s === RATED_SUPPLY ? " (ΔT50)" : ""}{s === HEAT_PUMP_SUPPLY ? ` ${t.heatPump}` : ""}</option>
              ))}
              <option value="custom">{t.waterTempCustom}</option>
            </select>
          </label>
          {isCustomSupply && (
            <input
              type="number"
              min="45"
              max="95"
              step="1"
              ref={supplyCustomRef}
              value={supplyCustom}
              onChange={(e) => setSupplyCustom(e.target.value)}
              placeholder="45–95 °C"
              className={`${reqCls(errSupply)} mb-2`}
            />
          )}
          <p className="text-xs text-gray-500 leading-relaxed mb-8">{t.waterTempHint}</p>

          <div className="flex gap-3">
            <button
              onClick={calculate}
              className="flex-1 h-12 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
            >
              {t.calculate}
            </button>
            <button
              onClick={reset}
              className="h-12 px-6 border border-gray-300 text-gray-700 font-bold rounded hover:bg-gray-100 transition-colors"
            >
              {t.reset}
            </button>
          </div>
        </div>

        <div>
          {submitted && !complete && (
            <div className="p-5 rounded-lg border border-gray-200 bg-gray-50 text-gray-600 font-semibold">{t.incomplete}</div>
          )}
          {result !== null && rec && snap && (
            <div className="animate-in">
              <div className="bg-gradient-to-br from-[#F97316] to-[var(--jd-orange-dark)] text-white p-8 mb-8 rounded-lg">
                <p className="text-sm text-white/80 mb-2">{t.resultRoomLoad}</p>
                <p className="text-5xl font-black text-white">{result.roomLoad.toLocaleString()} <span className="text-xl">{t.watts}</span></p>
                <p className="text-sm text-white/90 mt-4">{fmt(t.resultRatedNeed, { watts: result.ratedNeed.toLocaleString() })}</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
                <h3 className="text-lg font-bold mb-4">{t.howTitle}</h3>
                <ul className="space-y-2 text-sm text-gray-600 leading-relaxed">
                  {isWatts ? (
                    <li className="font-semibold text-gray-800">{fmt(t.howKnownWatts, { watts: result.roomLoad.toLocaleString() })}</li>
                  ) : (
                    <>
                      <li>{fmt(t.howVolume, { v: result.volume.toFixed(2) })}</li>
                      <li>{t.howFormula}</li>
                      <li>{fmt(t.howInsulation, { level: insulationLabel[insulation], q: INSULATION_COEFF[insulation] })}</li>
                      <li>{fmt(t.howRoom, { room: roomLabel[room], f: ROOM_FACTOR[room] })}</li>
                      <li>{fmt(t.howClimate, { country: climateLabel, f: climateFactor })}</li>
                      <li className="font-semibold text-gray-800">{fmt(t.howRoomLoad, { watts: result.roomLoad.toLocaleString() })}</li>
                    </>
                  )}
                  <li className="pt-2 border-t border-gray-100">{fmt(t.howDeltaT, { supply: result.supply, dt: result.deltaT })}</li>
                  <li>{fmt(t.howFactor, { f: result.factor.toFixed(2) })}</li>
                  <li className="font-semibold text-gray-800">{fmt(t.howRatedNeed, { watts: result.ratedNeed.toLocaleString() })}</li>
                  <li className="pt-2 border-t border-gray-100 text-gray-400 text-xs">{t.howNote}</li>
                </ul>
              </div>

              {!rec.primary && (
                <div className="p-5 mb-8 rounded-lg border-2 border-[var(--jd-orange)] bg-[#FFF7ED]">
                  <p className="font-bold text-[#1E293B] leading-snug">⚠️ {t.noFit}</p>
                  <a
                    href={`/${locale}/contact`}
                    data-umami-event="contact_click"
                    data-umami-event-src="calculator_nofit"
                    className="inline-flex h-11 items-center mt-4 px-5 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
                  >
                    {t.noFitCta} →
                  </a>
                </div>
              )}

              {rec.primary && (
                <>
                  <h3 className="text-xl font-bold mb-4">{t.primaryTitle}</h3>
                  <div className="p-5 pr-12 lg:pr-5 mb-8 rounded-lg border-2 border-[var(--jd-orange)] bg-[#FFF7ED]">
                    {/* Mobile: name and output stack, and pr-12 keeps text clear of the
                        floating contact button (ContactWidget: 48px at right-4 bottom-4). */}
                    <a href={`/${locale}/products/${rec.primary.p.slug}`} className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:items-center sm:gap-4 hover:underline">
                      <span className="font-extrabold text-lg text-[#1E293B]">{displayName(rec.primary.p)}</span>
                      <span className="text-[var(--jd-red)] font-bold whitespace-nowrap">{outputText(rec.primary.card)}</span>
                    </a>
                    {cardDetail(rec.primary.card, true)}
                    <p className="text-sm text-gray-500 mt-2 leading-relaxed border-t border-gray-100 pt-2">
                      💡 {room === "bathroom" ? t.whyBathroom : heating === "central" ? t.whyCentral : t.whyIndependent}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-4">
                      <a
                        href={quoteHref(rec.primary)}
                        data-umami-event="contact_click"
                        data-umami-event-src={rec.primary.card.kind === "ask" ? "calculator_ask_height" : isShort(rec.primary.card) ? "calculator_short" : "calculator_quote"}
                        className="inline-flex h-11 items-center px-5 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
                      >
                        {isShort(rec.primary.card) ? t.noFitCta : t.quoteCta} →
                      </a>
                      <a href={`/${locale}/products/${rec.primary.p.slug}`} className="inline-flex h-11 items-center text-[var(--jd-red)] font-bold text-sm">{t.viewProduct} →</a>
                    </div>
                  </div>
                </>
              )}

              {rec.alts.length > 0 && (
                <>
                  <h3 className="text-xl font-bold mb-4">{t.otherTitle}</h3>
                  <div className="grid gap-3">
                    {rec.alts.map((r) => (
                      <div key={r.p.slug} className="p-4 pr-12 lg:pr-4 border border-gray-200 rounded hover:border-[var(--jd-orange)] transition-colors">
                        <a href={`/${locale}/products/${r.p.slug}`} className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between sm:items-center sm:gap-4 hover:underline">
                          <span className="font-semibold">{displayName(r.p)}</span>
                          <span className="text-[var(--jd-red)] font-bold whitespace-nowrap">{outputText(r.card)}</span>
                        </a>
                        {cardDetail(r.card)}
                        {r.card.kind === "ask" && (
                          <a
                            href={quoteHref(r)}
                            data-umami-event="contact_click"
                            data-umami-event-src="calculator_ask_height"
                            className="inline-flex h-11 items-center mt-2 text-[var(--jd-red)] font-bold text-sm"
                          >
                            {t.noFitCta} →
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              <p className="text-gray-400 text-sm mt-6">{t.disclaimer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
