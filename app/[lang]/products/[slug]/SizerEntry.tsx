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
// Visual hierarchy: the quick inquiry's solid red button stays the primary
// CTA; this is a secondary (neutral outline + red ruler icon) action.
// `placement` lets the page render it twice — right under the title on mobile
// (inside the first viewport) and in the info column on desktop — with
// separate Umami sources.
export default function SizerEntry({
  t,
  placement = "desktop",
  className = "",
}: {
  t: { sizerEntry: string; sizerEntryWatts: string; sizerEntryHint: string };
  placement?: "mobile" | "desktop";
  className?: string;
}) {
  const src = placement === "mobile" ? "product_hero_m" : "product_hero";
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <a
          href="#sizer"
          onClick={(e) => open("room", e)}
          data-umami-event="sizer_entry"
          data-umami-event-src={src}
          className="inline-flex h-12 items-center gap-2 px-5 bg-white border border-gray-300 text-[#1E293B] font-extrabold rounded hover:border-[var(--jd-red)] hover:text-[var(--jd-red)] transition-colors"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-[var(--jd-red)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z" />
            <path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2" />
          </svg>
          {t.sizerEntry}
        </a>
        <a
          href="#sizer-watts"
          onClick={(e) => open("watts", e)}
          data-umami-event="sizer_entry"
          data-umami-event-src={`${src}_watts`}
          className="inline-flex min-h-11 items-center text-sm font-bold text-[var(--jd-red)] hover:underline"
        >
          {t.sizerEntryWatts} →
        </a>
      </div>
      <p className="text-xs text-gray-500 mt-1">{t.sizerEntryHint}</p>
    </div>
  );
}
