"use client";

// ============================================================================
// /ru/opt — Aquaflame 2027 invitation strip (below the first screen, never
// above the form). The page hides the site-wide AquaflameBar (HideOnLanding),
// so this is the only exhibition callout on the ad landing page.
// Facts and wording are copied verbatim from AquaflameBar.tsx and
// dictionaries/ru.json → heroSlides.aquaflame (booth B8155, hall 14 —
// owner-confirmed 2026-12-16; never edit the facts here, only there).
//
// Date gating mirrors AquaflameBar: hidden from 2027-02-05 00:00 Moscow time
//  - page.tsx skips rendering once a build happens after AQUAFLAME_EXPIRY_MS;
//  - the effect below hides it client-side on stale static HTML.
// ============================================================================

import { useEffect, useState } from "react";
import { AQUAFLAME_EXPIRY_MS } from "@/lib/constants";

export default function OptExpoStrip() {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (Date.now() >= AQUAFLAME_EXPIRY_MS) setExpired(true);
  }, []);

  if (expired) return null;

  return (
    <section aria-label="Выставка Aquaflame 2027" className="px-4 sm:px-6 lg:px-14 pt-8 lg:pt-12 max-w-[1400px] mx-auto">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-lg border border-[#F1E7DC] border-l-4 border-l-[var(--jd-red)] bg-[#FFF7ED] p-5 lg:px-8 lg:py-6">
        <div>
          <p className="text-[var(--jd-red)] uppercase jd-kicker mb-1">Aquaflame 2027 · 1–4 февраля</p>
          <h2 className="jd-card text-[#1E293B]">Приглашаем на наш стенд B8155</h2>
          <p className="text-gray-700 jd-small mt-1">Крокус Экспо, Красногорск · Зал 14</p>
        </div>
        <a
          href="#opt-form"
          data-umami-event="contact_click"
          data-umami-event-src="ru_opt_aquaflame"
          className="inline-flex items-center justify-center self-start lg:self-auto shrink-0 min-h-12 px-6 rounded bg-[var(--jd-red)] text-white jd-action hover:bg-orange-700 transition-colors"
        >
          Договориться о встрече
        </a>
      </div>
    </section>
  );
}
