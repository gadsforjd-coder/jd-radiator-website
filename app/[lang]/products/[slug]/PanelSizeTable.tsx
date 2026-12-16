"use client";

import { useState } from "react";
import { SUPPLY_PRESETS, HEAT_PUMP_SUPPLY, DELTA_RATED, outputAtSupply } from "@/lib/sizing";
import type { PanelSize } from "@/lib/panelSizes";

// The rated basis: flow 75 °C (return modelled as flow − 10) → ΔT50, factor 1.
const RATED_SUPPLY = DELTA_RATED + 25;

// Calculator P1 (owner 2026-12-16): per-size table whose output column follows
// the chosen flow temperature. Converted from the EN 442 ΔT50 rating with the
// model's tested exponent (PANEL_EXPONENT; 22K rows: DoP ΔT50/ΔT30 pair), so
// the 55/45 °C (ΔT30) column equals the spec row's ΔT30 figures.
export default function PanelSizeTable({
  sizes,
  exponent,
  u,
  t,
  heatPumpLabel,
}: {
  sizes: PanelSize[];
  exponent?: number;
  u: { mm: string; w: string; kg: string; l: string };
  t: { height: string; length: string; depth: string; heatOutput: string; weight: string; waterContent: string; sizeTableTemp: string; sizeTableNote: string; sizeTableNoteAt: string };
  heatPumpLabel: string;
}) {
  const [supply, setSupply] = useState<number>(RATED_SUPPLY);
  const th = "py-2 px-3 font-semibold text-gray-700";
  const td = "py-2 px-3 text-gray-600";
  return (
    <>
      <label className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3 text-sm">
        <span className="font-semibold text-gray-700">{t.sizeTableTemp}</span>
        <select
          value={String(supply)}
          onChange={(e) => setSupply(Number(e.target.value))}
          data-umami-event="size_table_temp"
          className="p-2 border border-gray-300 rounded bg-white"
        >
          {SUPPLY_PRESETS.map((s) => (
            <option key={s} value={String(s)}>
              {s} / {s - 10} °C{s === RATED_SUPPLY ? " (ΔT50)" : ""}{s === HEAT_PUMP_SUPPLY ? ` ${heatPumpLabel}` : ""}
            </option>
          ))}
        </select>
      </label>
      <div className="max-h-[420px] overflow-auto border border-gray-100 rounded">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-gray-50">
            <tr>
              <th className={th}>{t.height} ({u.mm})</th>
              <th className={th}>{t.length} ({u.mm})</th>
              <th className={th}>{t.depth} ({u.mm})</th>
              <th className={th}>
                {t.heatOutput} ({u.w})
                <span className="block text-xs font-normal text-gray-500">{supply} / {supply - 10} °C</span>
              </th>
              <th className={th}>{t.weight} ({u.kg})</th>
              <th className={th}>{t.waterContent} ({u.l})*</th>
            </tr>
          </thead>
          <tbody>
            {sizes.map((s) => (
              <tr key={`${s.h}x${s.l}`} className="border-t border-gray-100">
                <td className={td}>{s.h}</td>
                <td className={td}>{s.l}</td>
                <td className={td}>{s.d}</td>
                <td className={td}>{supply === RATED_SUPPLY ? s.q : outputAtSupply(s.q, supply, exponent, s.q30)}</td>
                <td className={td}>{s.w ?? "—"}</td>
                <td className={td}>{s.v ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Basis note follows the selected flow temperature, so it never
          contradicts the column header (ΔT50 rating vs converted value). */}
      <p className="text-xs text-gray-500 mt-2">
        {supply === RATED_SUPPLY
          ? t.sizeTableNote
          : t.sizeTableNoteAt.replace("{supply}", String(supply)).replace("{ret}", String(supply - 10))}
      </p>
    </>
  );
}
