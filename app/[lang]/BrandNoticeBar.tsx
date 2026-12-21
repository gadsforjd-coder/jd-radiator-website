// ============================================================================
// Site-wide brand notice marquee — ONE bar, identical structure in all 5
// locales, rendered on every page from app/[lang]/layout.tsx (owner 珊
// 2026-12-20). Replaces the former zh-only BrandProtectionBar (谨防仿冒 +
// green 如何识别正品 modal) and the homepage-only TrademarkTicker.
//
// Text = dictionaries/<locale>.json → announcement.counterfeit (warning; zh
// wording is LOCKED — line-passed by 店小二, hotline 022-69189950) followed by
// announcement.trademarks (official trademark notice). The whole sentence
// links to the locale's /trademarks page. Never name other brands here.
//
// Server component (no state). Reuses the globals.css .animate-marquee-fast
// animation, which pauses on hover and is disabled under
// prefers-reduced-motion. Stacking: relative z-30 so it paints above the
// homepage hero (z-10, pulled up over this slot via -mt-[96px]) while staying
// below the fixed header (z-50) and its dropdowns.
// ============================================================================

import Link from "next/link";
import type { Locale } from "@/lib/i18n";

export default function BrandNoticeBar({
  locale,
  warning,
  notice,
}: {
  locale: Locale;
  warning: string;
  notice: string;
}) {
  const label = `${warning} — ${notice}`;
  return (
    <Link
      href={`/${locale}/trademarks`}
      aria-label={label}
      className="relative z-30 block overflow-hidden bg-[#FEF0E0] hover:bg-[#FDE7CF] transition-colors border-b-2 border-[var(--jd-red)]"
    >
      <div className="animate-marquee-fast flex items-center gap-16 whitespace-nowrap py-2.5 w-max text-[#1E293B] jd-small">
        {[0, 1].map((i) => (
          <span key={i} aria-hidden className="flex items-center gap-16">
            <span>
              {warning}
              <span className="ml-6 text-[var(--jd-red)] font-bold">{notice} →</span>
            </span>
          </span>
        ))}
      </div>
    </Link>
  );
}
