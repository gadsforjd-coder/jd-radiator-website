"use client";

import type { SizingMode } from "@/lib/sizing";
import { gaEvent } from "@/lib/ga";

// Fire `sizing_mode` programmatically — used when a deep link (#sizer-watts /
// ?mode=watts) opens a surface straight in watts mode, which no click sees.
// The Umami tracker loads afterInteractive, so it may not exist yet on mount:
// retry briefly, then give up silently. Callers guard so it fires once.
export function trackSizingModeEntry(mode: SizingMode, src: string) {
  const data = { mode, src, via: "deeplink" };
  gaEvent("sizing_mode", data);
  let tries = 0;
  const attempt = () => {
    const u = (window as unknown as { umami?: { track: (n: string, d?: Record<string, string>) => void } }).umami;
    if (u) {
      try { u.track("sizing_mode", data); } catch {}
    } else if (++tries < 20) setTimeout(attempt, 500);
  };
  attempt();
}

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
          onClick={() => { if (m !== mode) onChange(m); }}
          // Only the NOT-selected option carries the click event: re-clicking
          // the current mode changes nothing, so it must not log sizing_mode.
          data-umami-event={mode === m ? undefined : "sizing_mode"}
          data-umami-event-mode={mode === m ? undefined : m}
          data-umami-event-src={mode === m ? undefined : src}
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
