// ============================================================================
// 首页商标公告滚动条 — all 5 locales, per owner 珊 (2026-12-02 "首页还是放上
// 滚动条"). One localized sentence (dictionaries/<locale>.json →
// announcement.trademarks) scrolling marquee-style; the whole bar links to
// that locale's /trademarks page.
//
// Server component (no state needed). Reuses the globals.css marquee
// animation, which already pauses on hover (.animate-marquee-fast:hover) and
// disables itself under prefers-reduced-motion. Rendered at the top of the
// homepage only (app/[lang]/page.tsx, before the hero): same stacking pattern
// as BrandProtectionBar/CantonFairBar — relative z-30 so it paints above the
// hero (which pulls itself up over this slot via -mt-[96px]) while staying
// below the fixed header (z-50).
// ============================================================================

import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export default function TrademarkTicker({ locale, text }: { locale: Locale; text: string }) {
  return (
    <Link
      href={`/${locale}/trademarks`}
      aria-label={text}
      className="relative z-30 block overflow-hidden bg-[#1E293B] hover:bg-[#2A3A52] transition-colors border-b border-white/10"
    >
      <div className="animate-marquee-fast flex items-center gap-16 whitespace-nowrap py-2 w-max text-[12px] sm:text-[13px] font-semibold text-white/90 leading-snug">
        {[0, 1].map((i) => (
          <span key={i} aria-hidden={i === 1} className="flex items-center gap-16">
            <span>
              {text}{" "}
              <span aria-hidden className="text-[var(--jd-orange)] font-bold">
                →
              </span>
            </span>
          </span>
        ))}
      </div>
    </Link>
  );
}
