"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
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
  designerRec,
  untabledHeightsInSlot,
  towelRec,
  pickPanel,
  surplusPct,
  HEAT_PUMP_SUPPLY,
  RATED_SUPPLY,
  outputAtHeight as outputAtHeightOf,
  sectionsFor,
  type RoomType,
  type Insulation,
  type Heating,
  type SizingResult,
  type DesignerPick,
  type TowelPick,
} from "@/lib/sizing";
import { HEAT_TABLE, TOWEL_TABLE } from "@/lib/heatTable";
import type { PanelSize } from "@/lib/panelSizes";
import type { Product } from "@/lib/products";
import type { Dictionary } from "@/lib/dictionary";
import CountryPicker from "@/components/CountryPicker";
import SizingModeSwitch, { trackSizingModeEntry } from "@/components/SizingModeSwitch";
import { OPEN_SIZER_EVENT } from "./SizerEntry";

// Recommendation shapes per product family.
type Rec =
  | { kind: "size"; size: PanelSize; out: number; enough: boolean } // panel: one concrete size (largest in slot if not enough); out = unrounded output at the flow temperature (audit B01)
  | { kind: "sectionsAtHeight"; sections: number; per: number; height: number; beyond: boolean } // column / bimetal: N sections at chosen height (beyond = over MAX_SECTIONS_PER_RADIATOR → no count shown)
  | { kind: "designer"; pick: DesignerPick; askHeights: number[] } // welded designer: real SD/DD SKU from the catalog; askHeights = taller listed heights with no catalog data (audit B06)
  | { kind: "towel"; pick: TowelPick } // towel rail with passport data: real height × width size
  | { kind: "unitByHeight"; height: number; q: number; enough: boolean } // towel: one unit at best-fit (else tallest) height
  | { kind: "noFit"; askHeights?: number[] }; // nothing fits the install slot → ask the buyer to contact sales; askHeights (audit B06) → "contact sales for this height's output"

// Per-product room-sizing widget. Replaces the "download spec sheet" button:
// the buyer describes their room and gets a concrete spec for THIS product.
export default function ProductSizer({
  slug,
  model,
  category,
  heatRange,
  heights,
  panelSizes,
  panelExponent,
  locale,
  dict,
}: {
  slug: string;
  model: string; // for the B06 inquiry prefill
  category: Product["category"];
  heatRange: string;
  heights: string;
  panelSizes: PanelSize[];
  panelExponent?: number; // PANEL_EXPONENT[slug] — same exponent as the size table
  locale: string;
  dict: Dictionary;
}) {
  const t = dict.calculator;
  const p = dict.products;

  // Column / bimetal: per-section watts scale ~linearly with radiator height.
  const heightList = parseHeights(heights);
  const defaultHeight =
    heightList.length === 0
      ? 0
      : heightList.includes(600)
        ? 600
        : heightList[Math.floor(heightList.length / 2)];

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SizingMode>("room");
  const [knownWatts, setKnownWatts] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const knownWattsRef = useRef<HTMLInputElement>(null);
  const deepLinkTracked = useRef(false);

  // Calculator P1: the first-screen SizerEntry (event) and #sizer / #sizer-watts
  // links (initial load, hashchange) open the sizer in the requested mode.
  useEffect(() => {
    const openIn = (m: SizingMode) => {
      setMode(m);
      setOpen(true);
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
    const fromHash = () => {
      if (location.hash === "#sizer") openIn("room");
      else if (location.hash === "#sizer-watts") {
        openIn("watts");
        // Deep-link entry straight into watts mode: no switch click happens,
        // so log sizing_mode here — once per page view.
        if (!deepLinkTracked.current) {
          deepLinkTracked.current = true;
          trackSizingModeEntry("watts", "sizer");
        }
      }
    };
    const onEvent = (e: Event) => openIn((e as CustomEvent<SizingMode>).detail === "watts" ? "watts" : "room");
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(OPEN_SIZER_EVENT, onEvent);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(OPEN_SIZER_EVENT, onEvent);
    };
  }, []);
  const [sectionHeight, setSectionHeight] = useState(defaultHeight);
  // Dimensions as raw strings so inputs can be cleared / typed freely.
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("2.7");
  // Install-position clearance (mm) — required; constrains which sizes fit.
  const [installH, setInstallH] = useState("");
  const [installW, setInstallW] = useState("");
  const [room, setRoom] = useState<RoomType>("living");
  const [insulation, setInsulation] = useState<Insulation>("average");
  // Heating method is required with no default → force an explicit choice.
  const [heating, setHeating] = useState<Heating | "">("");
  const [country, setCountry] = useState<Country | null>(null);
  const [supplyPreset, setSupplyPreset] = useState<string>(String(SUPPLY_DEFAULT.central));
  const [supplyCustom, setSupplyCustom] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const lengthRef = useRef<HTMLInputElement>(null);
  const widthRef = useRef<HTMLInputElement>(null);
  const heightRef = useRef<HTMLInputElement>(null);
  const installHRef = useRef<HTMLInputElement>(null);
  const installWRef = useRef<HTMLInputElement>(null);
  const heatingRef = useRef<HTMLSelectElement>(null);
  const supplyCustomRef = useRef<HTMLInputElement>(null);

  const climateFactor = country ? country.factor : OTHER_FACTOR;
  const isCustomSupply = supplyPreset === "custom";
  const posNum = (s: string) => {
    const n = parseFloat(s);
    return Number.isFinite(n) && n > 0;
  };
  // Required-field errors — only shown after a Calculate attempt.
  const errLength = submitted && !posNum(length);
  const errWidth = submitted && !posNum(width);
  const errHeight = submitted && !posNum(height);
  const errInstallH = submitted && !posNum(installH);
  const errInstallW = submitted && !posNum(installW);
  const errHeating = submitted && heating === "";
  const installHmm = parseFloat(installH) || 0;
  const installWmm = parseFloat(installW) || 0;
  // Heights that physically fit the install-slot clearance (mm).
  const availHeights = heightList.filter((h) => installHmm <= 0 || h <= installHmm);

  function changeHeating(h: Heating | "") {
    setHeating(h);
    if (h) setSupplyPreset(String(SUPPLY_DEFAULT[h]));
    setSupplyCustom("");
  }

  function reset() {
    setKnownWatts("");
    setLength("");
    setWidth("");
    setHeight("2.7");
    setInstallH("");
    setInstallW("");
    setRoom("living");
    setInsulation("average");
    setHeating("");
    setCountry(null);
    setSupplyPreset(String(SUPPLY_DEFAULT.central));
    setSupplyCustom("");
    setSectionHeight(defaultHeight);
    setSubmitted(false);
  }

  // Output watts at a given height, scaling ~linearly between the shortest
  // height (range lower bound) and the tallest (upper bound) — the same lib
  // function the standalone calculator uses. For column / bimetal this is
  // per-section watts; for designer / towel it is whole-unit watts (heatRange
  // is the whole-unit range there). Unrounded.
  function outputAtHeight(h: number): number {
    const { min, max } = parseRange(heatRange);
    return outputAtHeightOf(h, heightList, min, max);
  }

  // Given the sizing result, recommend a concrete spec for THIS product.
  // qNeed = rated need (ΔT50); panels are compared at the flow temperature
  // against the room load instead (audit B01, same basis as the size table).
  function buildRec(qNeed: number, load: number, supply: number): Rec | null {
    if (category === "panel" && panelSizes.length > 0) {
      // v1.3 (owner 12-16): ONE size only. If no single size in the slot
      // covers the need → the largest one + how far short; how many units and
      // where is the installer's call — we never give a count or a total.
      const pick = pickPanel(panelSizes, load, installHmm, installWmm, supply, panelExponent);
      return pick ? { kind: "size", size: pick.size, out: pick.out, enough: pick.enough } : { kind: "noFit" };
    }
    if (category === "column" || category === "bimetal") {
      // Clamp the chosen section height to what fits the install slot.
      if (availHeights.length === 0) return { kind: "noFit" };
      const h = availHeights.includes(sectionHeight) ? sectionHeight : availHeights[availHeights.length - 1];
      const per = outputAtHeight(h);
      if (per > 0) {
        // Audit B02: count from the UNROUNDED per-section output (shared lib
        // rule with the standalone calculator); round only for display.
        const plan = sectionsFor(qNeed, per);
        return {
          kind: "sectionsAtHeight",
          sections: plan.n,
          per: Math.round(per),
          height: h,
          beyond: plan.beyond,
        };
      }
      return null;
    }
    // Welded designer: pick a real SD/DD SKU from the catalog heat table.
    if (category === "designer" && HEAT_TABLE[slug]?.length) {
      const pick = designerRec(HEAT_TABLE[slug], qNeed, installHmm, installWmm);
      const askHeights = untabledHeightsInSlot(HEAT_TABLE[slug], heightList, installHmm);
      return pick ? { kind: "designer", pick, askHeights } : { kind: "noFit", askHeights };
    }
    // Towel rail with per-size passport data: pick a real height × width size.
    if (category === "towel" && TOWEL_TABLE[slug]?.length) {
      const pick = towelRec(TOWEL_TABLE[slug], qNeed, installHmm, installWmm);
      return pick ? { kind: "towel", pick } : { kind: "noFit" };
    }
    // Towel (and any designer without a catalog table): whole-unit output scales
    // ~linearly with height. Restrict to heights that fit the install slot.
    if (heightList.length > 0 && availHeights.length === 0) return { kind: "noFit" };
    const hs = availHeights;
    if (hs.length > 0) {
      const fitH = hs.find((h) => outputAtHeight(h) >= qNeed);
      if (fitH !== undefined) {
        return { kind: "unitByHeight", height: fitH, q: Math.round(outputAtHeight(fitH)), enough: true };
      }
      // Even the tallest fitting unit is not enough → show that one + the gap.
      const hMax = hs[hs.length - 1];
      const per = outputAtHeight(hMax);
      if (per > 0) return { kind: "unitByHeight", height: hMax, q: Math.round(per), enough: false };
    }
    return null;
  }

  const supplyCustomNum = parseFloat(supplyCustom);
  const badSupply = isCustomSupply && !(Number.isFinite(supplyCustomNum) && supplyCustomNum >= 45 && supplyCustomNum <= 95);
  const errSupply = submitted && badSupply;
  const isWatts = mode === "watts";
  const knownWattsNum = parseFloat(knownWatts);
  const badKnownWatts = !(Number.isFinite(knownWattsNum) && knownWattsNum >= KNOWN_WATTS_MIN && knownWattsNum <= KNOWN_WATTS_MAX);
  const errKnownWatts = submitted && badKnownWatts;
  // Watts mode skips the room estimate (dims / type / insulation / heating /
  // country); install slot + flow temperature still apply.
  const requiredChecks: [boolean, React.RefObject<HTMLInputElement | HTMLSelectElement | null>][] = isWatts
    ? [
        [badKnownWatts, knownWattsRef],
        [!posNum(installH), installHRef],
        [!posNum(installW), installWRef],
        [badSupply, supplyCustomRef],
      ]
    : [
        [!posNum(length), lengthRef],
        [!posNum(width), widthRef],
        [!posNum(height), heightRef],
        [!posNum(installH), installHRef],
        [!posNum(installW), installWRef],
        [heating === "", heatingRef],
        [badSupply, supplyCustomRef],
      ];
  const complete = requiredChecks.every(([bad]) => !bad);

  // v1.2 (owner 12-16): after the first Calculate, the result is derived from
  // the CURRENT inputs on every render (load, rated need, how-list and spec all
  // from one snapshot); incomplete inputs hide the result.
  function calculate() {
    setSubmitted(true);
    const firstBad = requiredChecks.find(([bad]) => bad);
    if (firstBad) {
      const el = firstBad[1].current;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
    }
  }

  const supplyTemp = isCustomSupply ? supplyCustomNum : parseFloat(supplyPreset);
  const result: SizingResult | null =
    !(submitted && complete)
      ? null
      : isWatts
        ? computeFromWatts(knownWattsNum, supplyTemp)
        : computeSizing({
          length: parseFloat(length),
          width: parseFloat(width),
          height: parseFloat(height),
          room,
          insulation,
          climateFactor,
          supplyTemp,
        });
  const rec: Rec | null = result ? buildRec(result.qRatedNeed, result.qRoom, result.supply) : null;
  // v1.3: when one unit is not enough — largest size in the slot, how far
  // short, and "how many / where is the installer's call". No count, no total.
  // Panels (audit B01): output at the flow temperature vs the room load.
  const need = rec?.kind === "size" ? (result?.qRoom ?? 0) : (result?.qRatedNeed ?? 0);
  const exactQ = rec?.kind === "size" ? rec.out : undefined;
  const panelAtTemp = rec?.kind === "size" && rec.out !== rec.size.q;
  const shortLine = (q: number) => fmt(t.planShort, { q: q.toLocaleString(), need: need.toLocaleString(), gap: Math.ceil(need - (exactQ ?? q)).toLocaleString() });
  const singleLine = (q: number) => fmt(t.planSingle, { unit: q.toLocaleString(), need: need.toLocaleString(), pct: surplusPct(exactQ ?? q, need) });
  const enough =
    rec?.kind === "size" || rec?.kind === "unitByHeight" ? rec.enough
    : rec?.kind === "designer" || rec?.kind === "towel" ? rec.pick.enough
    : rec?.kind === "sectionsAtHeight" ? !rec.beyond
    : true;
  const unitQ =
    rec?.kind === "size" ? Math.round(rec.out)
    : rec?.kind === "unitByHeight" ? rec.q
    : rec?.kind === "designer" || rec?.kind === "towel" ? rec.pick.watt
    : 0;

  const fmt = (tpl: string, vars: Record<string, string | number>) =>
    tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
  // Audit B06: inquiry link prefilled with model + the height(s) to quote.
  const askHref = (hs: number[]) =>
    `/${locale}/contact?msg=${encodeURIComponent(fmt(t.quoteMsg, { plan: `${model} H ${hs.join(" / ")} mm`, watts: result?.qRatedNeed.toLocaleString() ?? "" }))}`;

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
  const climateLabel = country ? countryName(country, locale) : t.countryOther;

  const inputCls = "w-full p-3 border border-gray-300 rounded";
  const selectCls = "w-full p-3 border border-gray-300 rounded bg-white";
  const reqCls = (bad: boolean) => `w-full p-3 border rounded ${bad ? "border-red-500 bg-red-50" : "border-gray-300"}`;
  const reqSelCls = (bad: boolean) => `w-full p-3 border rounded bg-white ${bad ? "border-red-500 bg-red-50" : "border-gray-300"}`;
  const Req = () => <span className="text-[var(--jd-red)]"> *</span>;

  return (
    <div ref={rootRef} id="sizer" className="w-full scroll-mt-24">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-12 items-center px-6 bg-white border border-gray-300 font-extrabold rounded hover:border-gray-500 transition-colors"
      >
        {p.sizeThisProduct} {open ? "▲" : "▾"}
      </button>

      {open && (
        <div className="mt-6 border border-gray-200 rounded-lg bg-gray-50 p-6 lg:p-8 animate-in">
          <SizingModeSwitch mode={mode} onChange={(m) => { setMode(m); setSubmitted(false); }} labels={t} src="sizer" />
          {isWatts ? (
            <>
              <label className="block mb-2">
                <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.knownWatts}<Req /></span>
                <input ref={knownWattsRef} type="number" min={KNOWN_WATTS_MIN} max={KNOWN_WATTS_MAX} step="10" value={knownWatts} onChange={(e) => setKnownWatts(e.target.value)} placeholder={`${KNOWN_WATTS_MIN}–${KNOWN_WATTS_MAX}`} className={reqCls(errKnownWatts)} />
              </label>
              <p className="text-xs text-gray-500 leading-relaxed mb-4">{t.knownWattsHint}</p>
            </>
          ) : (
          <>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomLength}<Req /></span>
              <input ref={lengthRef} type="number" min="1" max="50" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} className={reqCls(errLength)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomWidth}<Req /></span>
              <input ref={widthRef} type="number" min="1" max="50" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className={reqCls(errWidth)} />
            </label>
          </div>
          <label className="block mb-4">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomHeight}<Req /></span>
            <input ref={heightRef} type="number" min="2" max="6" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} className={reqCls(errHeight)} />
          </label>
          </>
          )}
          <div className="grid grid-cols-2 gap-4 mb-2">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.installHeight}<Req /></span>
              <input ref={installHRef} type="number" min="100" max="3000" step="10" value={installH} onChange={(e) => setInstallH(e.target.value)} className={reqCls(errInstallH)} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.installWidth}<Req /></span>
              <input ref={installWRef} type="number" min="100" max="6000" step="10" value={installW} onChange={(e) => setInstallW(e.target.value)} className={reqCls(errInstallW)} />
            </label>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">{t.installHint}</p>
          {!isWatts && (
          <>
          <label className="block mb-4">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.roomType}</span>
            <select value={room} onChange={(e) => setRoom(e.target.value as RoomType)} className={selectCls}>
              <option value="living">{t.roomTypeLiving}</option>
              <option value="bedroom">{t.roomTypeBedroom}</option>
              <option value="bathroom">{t.roomTypeBathroom}</option>
              <option value="kitchen">{t.roomTypeKitchen}</option>
              <option value="office">{t.roomTypeOffice}</option>
            </select>
          </label>
          <label className="block mb-4">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.insulation}</span>
            <select value={insulation} onChange={(e) => setInsulation(e.target.value as Insulation)} className={selectCls}>
              <option value="good">{t.insulationGood}</option>
              <option value="average">{t.insulationAverage}</option>
              <option value="poor">{t.insulationPoor}</option>
            </select>
          </label>
          </>
          )}
          {(category === "column" || category === "bimetal") && availHeights.length > 0 && (
            <label className="block mb-4">
              <span className="text-sm font-semibold text-gray-700 mb-1 block">{p.sectionHeight}</span>
              <select
                value={String(availHeights.includes(sectionHeight) ? sectionHeight : availHeights[availHeights.length - 1])}
                onChange={(e) => setSectionHeight(Number(e.target.value))}
                className={selectCls}
              >
                {availHeights.map((h) => (
                  <option key={h} value={String(h)}>{h} mm</option>
                ))}
              </select>
            </label>
          )}

          {!isWatts && (
          <>
          <label className="block mb-2">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.heatingMethod}<Req /></span>
            <select ref={heatingRef} value={heating} onChange={(e) => changeHeating(e.target.value as Heating | "")} className={reqSelCls(errHeating)}>
              <option value="" disabled>{t.heatingSelect}</option>
              <option value="central">{t.heatingCentral}</option>
              <option value="independent">{t.heatingIndependent}</option>
            </select>
          </label>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">
            {heating === "central" ? t.heatingCentralDesc : heating === "independent" ? t.heatingIndependentDesc : t.heatingSelectHint}
          </p>

          <div className="block mb-2">
            <span className="text-sm font-semibold text-gray-700 mb-1 block">{t.country}</span>
            <CountryPicker value={country} onChange={setCountry} locale={locale} dict={t} className={selectCls} />
          </div>
          <p className="text-xs text-gray-500 leading-relaxed mb-4">{t.countryHint}</p>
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
          <p className="text-xs text-gray-500 leading-relaxed mb-6">{t.waterTempHint}</p>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={calculate}
              className="flex-1 h-12 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
            >
              {t.calculate}
            </button>
            <button
              type="button"
              onClick={reset}
              className="h-12 px-6 border border-gray-300 text-gray-700 font-bold rounded hover:bg-gray-100 transition-colors"
            >
              {t.reset}
            </button>
          </div>

          {submitted && !complete && (
            <div className="mt-6 p-5 rounded-lg border border-gray-200 bg-white text-gray-600 font-semibold">{t.incomplete}</div>
          )}
          {result && (
            <div className="mt-6 animate-in">
              {rec?.kind === "noFit" && (
                <div className="border-2 border-[var(--jd-orange)] bg-[#FFF7ED] p-6 rounded-lg mb-6">
                  <p className="text-base font-bold text-[#1E293B] leading-snug">⚠️ {rec.askHeights?.length ? fmt(t.askHeight, { heights: rec.askHeights.join(" / ") }) : t.noFit}</p>
                  <p className="text-sm text-gray-600 mt-2">{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                  <Link
                    href={rec.askHeights?.length ? askHref(rec.askHeights) : `/${locale}/contact`}
                    data-umami-event="contact_click"
                    data-umami-event-src={rec.askHeights?.length ? "sizer_ask_height" : "sizer_nofit"}
                    className="inline-flex h-11 items-center mt-4 px-5 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
                  >
                    {t.noFitCta} →
                  </Link>
                </div>
              )}
              {rec && rec.kind !== "noFit" && (
                <div className={enough ? "bg-gradient-to-br from-[#F97316] to-[var(--jd-orange-dark)] text-white p-6 rounded-lg mb-6" : "border-2 border-[var(--jd-orange)] bg-[#FFF7ED] text-[#1E293B] p-6 rounded-lg mb-6"}>
                  {rec.kind === "size" && (
                    <>
                      <p className="text-lg font-black leading-snug">
                        {fmt(rec.size.w != null ? p.recSize : p.recSizeNoWeight, {
                          h: rec.size.h,
                          l: rec.size.l,
                          d: rec.size.d,
                          q: Math.round(rec.out).toLocaleString(),
                          w: rec.size.w ?? "",
                        })}
                      </p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                      {panelAtTemp && (
                        <p className={`text-xs mt-1 ${enough ? "text-white/80" : "text-gray-500"}`}>{fmt(t.planAtTemp, { supply: result.supply, ret: result.supply - 10 })}</p>
                      )}
                    </>
                  )}
                  {rec.kind === "sectionsAtHeight" && rec.beyond && (
                    <>
                      <p className="text-lg font-black leading-snug">{t.sectionsBeyond}</p>
                      <p className="text-sm mt-2 text-gray-600">{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                      <Link
                        href={`/${locale}/contact`}
                        data-umami-event="contact_click"
                        data-umami-event-src="sizer_beyond"
                        className="inline-flex h-11 items-center mt-4 px-5 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
                      >
                        {t.noFitCta} →
                      </Link>
                    </>
                  )}
                  {rec.kind === "sectionsAtHeight" && !rec.beyond && (
                    <>
                      <p className="text-lg font-black leading-snug">
                        {fmt(p.recSectionsAtHeight, {
                          n: rec.sections,
                          h: rec.height,
                          per: rec.per,
                          need: result.qRatedNeed.toLocaleString(),
                        })}
                      </p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{t.sectionsNote}</p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                    </>
                  )}
                  {rec.kind === "designer" && (
                    <>
                      <p className="text-lg font-black leading-snug">
                        {fmt(p.recDesigner, {
                          cfg: rec.pick.cfg === "SD" ? p.designerSD : p.designerDD,
                          h: rec.pick.h,
                          w: rec.pick.w,
                          pipes: rec.pick.pipes,
                          q: rec.pick.watt.toLocaleString(),
                          need: result.qRatedNeed.toLocaleString(),
                        })}
                      </p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                      {!enough && rec.askHeights.length > 0 && (
                        <p className="text-sm mt-2 text-gray-600">{fmt(t.askHeight, { heights: rec.askHeights.join(" / ") })}</p>
                      )}
                    </>
                  )}
                  {rec.kind === "towel" && (
                    <>
                      <p className="text-lg font-black leading-snug">
                        {fmt(p.recTowel, {
                          h: rec.pick.h,
                          w: rec.pick.w,
                          d: rec.pick.d,
                          bars: rec.pick.bars,
                          q: rec.pick.watt.toLocaleString(),
                        })}
                      </p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                    </>
                  )}
                  {rec.kind === "unitByHeight" && (
                    <>
                      <p className="text-lg font-black leading-snug">
                        {rec.enough
                          ? fmt(p.recSizeByHeight, { h: rec.height, q: rec.q.toLocaleString(), need: result.qRatedNeed.toLocaleString() })
                          : fmt(p.recHeight, { h: rec.height })}
                      </p>
                      <p className={`text-sm mt-2 ${enough ? "text-white/90" : "text-gray-600"}`}>{fmt(t.resultRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</p>
                    </>
                  )}
                  {rec.kind !== "sectionsAtHeight" && !(rec.kind === "unitByHeight" && rec.enough) &&
                    (enough ? (
                      <p className="text-sm text-white font-semibold mt-2">✓ {singleLine(unitQ)}</p>
                    ) : (
                      <>
                        <p className="text-sm text-[var(--jd-orange-dark)] font-semibold mt-2">{shortLine(unitQ)}</p>
                        <Link
                          href={rec.kind === "designer" && rec.askHeights.length > 0 ? askHref(rec.askHeights) : `/${locale}/contact`}
                          data-umami-event="contact_click"
                          data-umami-event-src={rec.kind === "designer" && rec.askHeights.length > 0 ? "sizer_ask_height" : "sizer_short"}
                          className="inline-flex h-11 items-center mt-4 px-5 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors"
                        >
                          {t.noFitCta} →
                        </Link>
                      </>
                    ))}
                </div>
              )}

              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <h4 className="text-base font-bold mb-3">{t.howTitle}</h4>
                <ul className="space-y-2 text-sm text-gray-600 leading-relaxed">
                  {isWatts ? (
                    <li className="font-semibold text-gray-800">{fmt(t.howKnownWatts, { watts: result.qRoom.toLocaleString() })}</li>
                  ) : (
                    <>
                      <li>{fmt(t.howVolume, { v: result.volume.toFixed(2) })}</li>
                      <li>{t.howFormula}</li>
                      <li>{fmt(t.howInsulation, { level: insulationLabel[insulation], q: INSULATION_COEFF[insulation] })}</li>
                      <li>{fmt(t.howRoom, { room: roomLabel[room], f: ROOM_FACTOR[room] })}</li>
                      <li>{fmt(t.howClimate, { country: climateLabel, f: climateFactor })}</li>
                      <li className="font-semibold text-gray-800">{fmt(t.howRoomLoad, { watts: result.qRoom.toLocaleString() })}</li>
                    </>
                  )}
                  <li className="pt-2 border-t border-gray-100">{fmt(t.howDeltaT, { supply: result.supply, dt: result.deltaT })}</li>
                  <li>{fmt(t.howFactor, { f: result.F.toFixed(2) })}</li>
                  <li className="font-semibold text-gray-800">{fmt(t.howRatedNeed, { watts: result.qRatedNeed.toLocaleString() })}</li>
                  <li className="pt-2 border-t border-gray-100 text-gray-400 text-xs">{t.howNote}</li>
                </ul>
              </div>
              <p className="text-gray-400 text-sm mt-4">{t.disclaimer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
