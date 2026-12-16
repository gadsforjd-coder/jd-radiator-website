"use client";

import type { SizingMode } from "@/lib/sizing";

// Event the product-page ProductSizer listens for: open it (in the given mode)
// and scroll it into view. Plain #sizer / #sizer-watts hrefs keep the link
// useful without JS and when opened in a new tab.
export const OPEN_SIZER_EVENT = "jd:open-sizer";
export const sizerHash = (mode: SizingMode) => (mode === "watts" ? "#sizer-watts" : "#sizer");

function open(mode: SizingMode, e: React.MouseEvent) {
  e.preventDefault();
  history.replaceState(null, "", sizerHash(mode));
  window.dispatchEvent(new CustomEvent<SizingMode>(OPEN_SIZER_EVENT, { detail: mode }));
}

// Calculator P1 (owner 2026-12-16): first-screen "help me choose a size" entry
// next to the main image / inquiry, instead of the sizer ~8 screens down.
export default function SizerEntry({ t }: { t: { sizerEntry: string; sizerEntryWatts: string; sizerEntryHint: string } }) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <a
          href="#sizer"
          onClick={(e) => open("room", e)}
          data-umami-event="sizer_entry"
          data-umami-event-src="product_hero"
          className="inline-flex h-12 items-center px-6 bg-white border-2 border-[var(--jd-red)] text-[var(--jd-red)] font-extrabold rounded hover:bg-red-50 transition-colors"
        >
          📐 {t.sizerEntry} →
        </a>
        <a
          href="#sizer-watts"
          onClick={(e) => open("watts", e)}
          data-umami-event="sizer_entry"
          data-umami-event-src="product_hero_watts"
          className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--jd-red)] hover:underline"
        >
          {t.sizerEntryWatts} →
        </a>
      </div>
      <p className="text-xs text-gray-500 mt-2">{t.sizerEntryHint}</p>
    </div>
  );
}
