"use client";

// ============================================================================
// Aquaflame 2027 (Moscow, Crocus Expo) announcement bar — /ru only, per owner
// 珊 (2026-12-16; booth B8155, hall 14 owner-confirmed — never edit here).
// Shown site-wide on the ru locale so Yandex Direct visitors see it on every
// landing page; id="aquaflame" is the anchor the Yandex sitelink points at.
//
// Date gating: hidden from 2027-02-05 00:00 Moscow time (day after the show):
//  - layout.tsx skips rendering once a build happens after expiry;
//  - the effect below hides it client-side on stale static HTML.
// ============================================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { AQUAFLAME_EXPIRY_MS } from "@/lib/constants";

export default function AquaflameBar() {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (Date.now() >= AQUAFLAME_EXPIRY_MS) setExpired(true);
  }, []);

  if (expired) return null;

  return (
    // relative z-30: same stacking pattern as CantonFairBar/BrandProtectionBar.
    <Link
      id="aquaflame"
      href="/ru/contact"
      className="relative z-30 block scroll-mt-[96px] bg-[var(--jd-red)] hover:bg-[var(--jd-orange-dark)] transition-colors text-white text-center text-[12px] sm:text-[13px] font-semibold leading-snug px-4 py-2"
    >
      Приглашаем на выставку Aquaflame 2027 — 1–4 февраля · Крокус Экспо, Красногорск · Зал 14 · Стенд B8155. Договориться о встрече
      <span aria-hidden className="ml-1.5">→</span>
    </Link>
  );
}
