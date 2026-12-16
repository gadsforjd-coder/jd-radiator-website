"use client";

import type { SizingMode } from "@/lib/sizing";

// Calculator P1 (owner 2026-12-16): ONE shared "I already know the watts" entry
// for both the standalone calculator and the per-product sizer — same control,
// same labels, so the two surfaces never drift apart.
export default function SizingModeSwitch({
  mode,
  onChange,
  labels,
  src,
}: {
  mode: SizingMode;
  onChange: (m: SizingMode) => void;
  labels: { modeRoom: string; modeWatts: string };
  src: string; // Umami source tag (calculator / sizer)
}) {
  const opts: [SizingMode, string][] = [
    ["room", labels.modeRoom],
    ["watts", labels.modeWatts],
  ];
  return (
    <div role="radiogroup" className="grid grid-cols-2 gap-1 p-1 mb-5 bg-white border border-gray-300 rounded">
      {opts.map(([m, label]) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          data-umami-event="sizing_mode"
          data-umami-event-mode={m}
          data-umami-event-src={src}
          className={`min-h-11 px-3 py-2 rounded text-sm font-bold leading-tight transition-colors ${
            mode === m ? "bg-[var(--jd-red)] text-white" : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
