"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAssignedSales } from "./useAssignedSales";
import { useWaHref } from "./ContactContext";

type CTA = {
  label: string;
  href: string;
  // Optional umami analytics attributes (rendered as data-umami-event / -src).
  event?: string;
  eventSrc?: string;
  // When true, render as a real external anchor (target=_blank) instead of <Link>
  // — required for off-site links like WhatsApp under this Next config.
  external?: boolean;
  // When true, this is the sales WhatsApp CTA: its href is resolved at runtime
  // to the visitor's assigned salesperson (per-visitor rotation) and the umami
  // event carries that person's name. SSR default = Lu Nan, so the cached hero
  // markup is unchanged.
  salesWa?: boolean;
  // Same-page fragment target (e.g. "#quick-inquiry"). When set, the CTA renders
  // as a plain in-page <a href="#…"> so the browser smooth-scrolls to the anchor
  // (html{scroll-behavior:smooth} in globals.css) instead of a Next route change
  // — keeps the visitor ON the page. `href` is ignored when `anchor` is set.
  anchor?: string;
};

export type HeroSlide = {
  image: string;
  kicker: string;
  title: string;
  lead: string;
  cta1: CTA;
  cta2?: CTA;
  // CSS object-position for the full-bleed photo. The hero is full-screen and the
  // slide images are 16:9, so object-cover crops on narrower (e.g. 16:10 laptop)
  // viewports. Anchoring the focal point (e.g. "left center" when the product sits
  // on the left) keeps the product fully visible instead of cropped off the edge.
  // Defaults to "center".
  focal?: string;
  // Optional short product-advantage points shown between the lead and the CTAs
  // (right-aligned, code-rendered — never baked into the photo).
  advantages?: string[];
};

// NOTE: this carousel previously supported a "promo" slide variant (baked-artwork
// banner shown object-contain over a blurred backdrop) used for the AquaTherm
// Almaty 2026 expo. That expo has passed and the variant was removed 2026-09-20.

const AUTO_ADVANCE_MS = 6000;

// Rotating, full-bleed hero carousel. Each slide reproduces the original static
// hero exactly (background photo + warm right-side scrim + right-aligned text
// block with two CTAs). The bottom stats strip is intentionally NOT part of this
// component — it stays pinned in page.tsx so the layout matches the old hero.
//
// Behaviour: auto-advances every 6s, pauses on hover/focus, exposes prev/next
// arrows and clickable dots, crossfades between slides, and honours
// prefers-reduced-motion (auto-advance disabled, crossfade still instant-safe).
export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const count = slides.length;
  // Assigned salesperson for any CTA flagged `salesWa` (per-visitor rotation).
  const { sales } = useAssignedSales();
  // Prefilled-greeting wa.me link for the assigned salesperson.
  const salesWaHref = useWaHref(sales.wa);

  const goTo = useCallback(
    (index: number) => setCurrent(((index % count) + count) % count),
    [count]
  );
  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  // Respect the user's reduced-motion preference for auto-advance.
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    // Safari < 14 only has the legacy addListener API (audit F5-P1-16).
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener?.(update);
    return () => mq.removeListener?.(update);
  }, []);

  // Auto-advance timer — disabled when paused, reduced-motion, or single slide.
  const currentRef = useRef(current);
  currentRef.current = current;
  useEffect(() => {
    if (paused || reducedMotion || count <= 1) return;
    const id = window.setInterval(() => {
      goTo(currentRef.current + 1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, count, goTo]);

  const pause = useCallback(() => setPaused(true), []);
  const resume = useCallback(() => setPaused(false), []);

  return (
    <div
      className="absolute inset-0 z-0"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocusCapture={pause}
      onBlurCapture={resume}
      role="region"
      aria-roledescription="carousel"
      aria-label="Hero highlights"
    >
      {slides.map((slide, i) => {
        const active = i === current;
        return (
          <div
            key={i}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              active ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={!active}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          >
            <Image
              src={slide.image}
              alt=""
              fill
              // natural orientation: radiator sits on the left, clear of the right-aligned headline.
              // focal anchors the crop so the product is never cut off on narrow viewports.
              className="object-cover"
              style={{ objectPosition: slide.focal ?? "center" }}
              {...(i === 0 ? { preload: true } : {})}
              sizes="100vw"
            />
            {/* Warm scrim concentrated on the right text column, fading to a clear photo */}
            <div className="absolute inset-0 bg-gradient-to-l from-[#431407]/80 via-[#431407]/35 to-transparent" />
            {/* Blend the hero bottom into the light page instead of black */}
            <div className="absolute bottom-0 left-0 right-0 h-44 bg-gradient-to-t from-[#FFF7ED] to-transparent" />

            {/* pt-24 keeps the vertically-centered text clear of the fixed 96px
                header — long kickers (e.g. RU) no longer slide under the nav. */}
            <div className="relative z-10 px-6 lg:px-14 w-full pt-24 pb-52 flex justify-end h-full items-center">
              <div className="animate-in max-w-3xl text-right">
                <p className="uppercase mb-2 lg:mb-6 jd-kicker [text-shadow:0_1px_10px_rgba(67,20,7,0.65)]">{slide.kicker}</p>
                <h1 className="text-white whitespace-pre-line jd-hero [text-shadow:0_2px_24px_rgba(67,20,7,0.45)]">{slide.title}</h1>
                <p className="text-white/90 mt-2 lg:mt-7 max-w-2xl ml-auto jd-lead whitespace-pre-line [text-shadow:0_1px_12px_rgba(67,20,7,0.5)]">{slide.lead}</p>
                {slide.advantages && slide.advantages.length > 0 && (
                  <ul className="mt-3 lg:mt-7 flex flex-col items-end gap-1.5 lg:gap-2.5">
                    {slide.advantages.map((adv, idx) => (
                      <li key={idx} className="flex items-center justify-end gap-2 text-white/95 jd-small [text-shadow:0_1px_10px_rgba(67,20,7,0.55)]">
                        {/* Keep each "·"-separated phrase intact so narrow (360px) screens wrap only at the separators. */}
                        <span>
                          {adv.split(" · ").map((part, j, arr) => (
                            <span key={j}>
                              <span className="whitespace-nowrap">{part}</span>
                              {j < arr.length - 1 ? "\u00a0· " : null}
                            </span>
                          ))}
                        </span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 lg:w-5 lg:h-5 shrink-0 text-orange-300" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex gap-2.5 lg:gap-4 mt-4 lg:mt-10 flex-wrap justify-end">
                  {slide.cta1.anchor ? (
                    <a href={slide.cta1.anchor} tabIndex={active ? 0 : -1} data-umami-event={slide.cta1.event} data-umami-event-src={slide.cta1.eventSrc} className="inline-flex min-h-11 lg:min-h-14 items-center px-5 lg:px-8 jd-action bg-[var(--jd-red)] text-white rounded-sm hover:bg-orange-700 transition-all hover:shadow-[0_0_30px_rgba(234,88,12,0.4)]">{slide.cta1.label}</a>
                  ) : slide.cta1.external ? (
                    <a href={slide.cta1.href} target="_blank" rel="noopener" tabIndex={active ? 0 : -1} data-umami-event={slide.cta1.event} data-umami-event-src={slide.cta1.eventSrc} className="inline-flex min-h-11 lg:min-h-14 items-center px-5 lg:px-8 jd-action bg-[var(--jd-red)] text-white rounded-sm hover:bg-orange-700 transition-all hover:shadow-[0_0_30px_rgba(234,88,12,0.4)]">{slide.cta1.label}</a>
                  ) : (
                    <Link href={slide.cta1.href} tabIndex={active ? 0 : -1} data-umami-event={slide.cta1.event} data-umami-event-src={slide.cta1.eventSrc} className="inline-flex min-h-11 lg:min-h-14 items-center px-5 lg:px-8 jd-action bg-[var(--jd-red)] text-white rounded-sm hover:bg-orange-700 transition-all hover:shadow-[0_0_30px_rgba(234,88,12,0.4)]">{slide.cta1.label}</Link>
                  )}
                  {slide.cta2 && (
                    slide.cta2.external ? (
                      <a href={slide.cta2.salesWa ? salesWaHref : slide.cta2.href} target="_blank" rel="noopener" tabIndex={active ? 0 : -1} data-umami-event={slide.cta2.event} data-umami-event-src={slide.cta2.eventSrc} data-umami-event-who={slide.cta2.salesWa ? sales.name : undefined} className="inline-flex min-h-11 lg:min-h-14 items-center px-5 lg:px-8 jd-action border border-white/60 bg-white/10 backdrop-blur-sm text-white rounded-sm hover:border-white hover:bg-white/20 transition-all">{slide.cta2.label}</a>
                    ) : (
                      <Link href={slide.cta2.href} tabIndex={active ? 0 : -1} data-umami-event={slide.cta2.event} data-umami-event-src={slide.cta2.eventSrc} className="inline-flex min-h-11 lg:min-h-14 items-center px-5 lg:px-8 jd-action border border-white/60 bg-white/10 backdrop-blur-sm text-white rounded-sm hover:border-white hover:bg-white/20 transition-all">{slide.cta2.label}</Link>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {count > 1 && (
        // Prev / next arrows grouped with the dots into a single bottom-center
        // control cluster. The next arrow used to sit at right-6 top-1/2, which
        // overlapped the right-aligned headline ("翻页箭头挡字"); moving both arrows
        // down beside the dots keeps all controls clear of the hero text.
        <div className="absolute left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 lg:gap-4">
          {/* Prev arrow */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="group w-9 h-9 lg:w-10 lg:h-10 hidden lg:flex items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm hover:bg-black/40 hover:border-white transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden><path d="m15 18-6-6 6-6" /></svg>
          </button>

          {/* Dot indicators */}
          <div className="flex items-center gap-2.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current}
                className={`h-2.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  i === current ? "w-7 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>

          {/* Next arrow */}
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="group w-9 h-9 lg:w-10 lg:h-10 hidden lg:flex items-center justify-center rounded-full border border-white/40 bg-black/20 text-white backdrop-blur-sm hover:bg-black/40 hover:border-white transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5" aria-hidden><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
