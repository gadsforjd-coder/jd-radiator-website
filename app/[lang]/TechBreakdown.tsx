"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";

interface Feature {
  title: string;
  desc: string;
  num: string;
  // Optional small muted footnote under the desc (e.g. "Proprietary patent").
  note?: string;
}

interface StatItem {
  value: string;
  label: string;
}

interface TechBreakdownProps {
  kicker: string;
  title: string;
  subtitle: string;
  features: Feature[];
  stats?: StatItem[];
  cutawayAlt: string;
  cutawayCaption: string;
}

const featureIcons = [
  // Water Channels — droplet
  <svg key="0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0L12 2.69z" /></svg>,
  // Steel Body — shield
  <svg key="1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
  // Surface Coating — layers
  <svg key="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>,
  // Custom Spec — cog
  <svg key="3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>,
];

export default function TechBreakdown({ kicker, title, subtitle, features, stats, cutawayAlt, cutawayCaption }: TechBreakdownProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  // Default-visible (D9): SSR/no-JS/script-failure render everything shown.
  // Only after hydration, and only if the section is still below the fold,
  // do we "arm" the entrance animation (hide, then reveal on scroll).
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Old browsers without IntersectionObserver: show content instead of leaving it at opacity 0.
    if (typeof IntersectionObserver === "undefined") return;
    // Already on screen at hydration: keep it shown, no animation (avoids flashing).
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setArmed(true);
    // threshold 0: this section is very tall on phones, so a ratio-based threshold
    // could keep everything hidden while the user is already looking at it.
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const shown = !armed || visible;

  return (
    <section ref={sectionRef} className="relative jd-sec-lg px-6 lg:px-14 bg-[#FFF7ED] overflow-hidden jd-tech">
      {/* Ambient background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-[var(--jd-red)]/[0.06] rounded-full blur-[200px]" />

      {/* Header */}
      <div className="relative z-10 text-center jd-head">
        <p className={`uppercase jd-kicker-gap jd-kicker jd-light transition-all duration-700 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>{kicker}</p>
        <h2 className={`text-[#1E293B] jd-section transition-all duration-700 delay-100 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>{title}</h2>
        <p className={`jd-lead-gap max-w-2xl mx-auto jd-lead jd-light transition-all duration-700 delay-200 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>{subtitle}</p>
      </div>

      {/* Main layout: product image center + feature cards */}
      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-8 lg:gap-6 items-center">
          {/* Left features */}
          <div className="flex flex-col gap-5">
            {features.slice(0, 2).map((f, i) => (
              <div
                key={f.num}
                className={`group relative p-6 rounded-2xl border transition-all duration-500 cursor-pointer ${
                  hovered === i
                    ? "border-[var(--jd-red)]/40 bg-[var(--jd-red)]/[0.06]"
                    : "border-[#F1E7DC] bg-white shadow-[0_4px_16px_rgba(30,41,59,0.05)] hover:border-[var(--jd-orange)]/40"
                } ${shown ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-10"}`}
                style={{ transitionDelay: shown ? `${400 + i * 150}ms` : "0ms" }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <div className="flex items-start gap-4 lg:flex-row-reverse lg:text-right">
                  <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    hovered === i ? "bg-[var(--jd-red)] text-white" : "bg-[#FFF7ED] text-[#64748B]"
                  }`}>
                    {featureIcons[i]}
                  </div>
                  <div className="flex-1">
                    <span className={`uppercase mb-2 block jd-index transition-colors duration-300 ${
                      hovered === i ? "text-[var(--jd-red)]" : "text-[#94A3B8]"
                    }`}>{f.num}</span>
                    <h3 className="text-[#1E293B] mb-1.5 jd-card">{f.title}</h3>
                    <p className="text-[#64748B] jd-body">{f.desc}</p>
                    {f.note && <p className="mt-2 text-xs font-medium tracking-wide text-[#94A3B8]">{f.note}</p>}
                  </div>
                </div>
                {/* Active indicator line */}
                <div className={`absolute top-1/2 -translate-y-1/2 right-0 w-0.5 h-8 rounded-full transition-all duration-300 ${
                  hovered === i ? "bg-[var(--jd-red)] opacity-100" : "bg-transparent opacity-0"
                }`} />
              </div>
            ))}
          </div>

          {/* Center cutaway anatomy diagram with interactive hover zones */}
          <div className={`relative order-first lg:order-none transition-all duration-1000 delay-300 ${shown ? "opacity-100 scale-100" : "opacity-0 scale-90"}`}>
            {/* Glow behind product */}
            <div className={`absolute -inset-12 rounded-full transition-opacity duration-1000 ${
              hovered !== null ? "opacity-100" : "opacity-60"
            }`} style={{
              background: "radial-gradient(ellipse at center, rgba(234,88,12,0.12) 0%, rgba(234,88,12,0.04) 40%, transparent 70%)"
            }} />

            <div className="relative w-[320px] sm:w-[380px] lg:w-[460px] mx-auto">
              {/* Subtle ring */}
              <div className="absolute -inset-3 rounded-3xl border border-[#1E293B]/[0.06]" />

              {/* White showcase card holding the cutaway */}
              <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white border border-[#F1E7DC] shadow-[0_10px_40px_rgba(30,41,59,0.10)]">
                <Image
                  src="/assets/ai-images/cutaway-peel.png"
                  alt={cutawayAlt}
                  fill
                  className="object-contain p-2 select-none"
                  sizes="460px"
                />
              </div>

              {/* Caption chip */}
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[var(--jd-red)] text-white text-xs font-black shadow-lg w-max max-w-[calc(100%-1rem)] text-center">
                {cutawayCaption}
              </div>
            </div>
          </div>

          {/* Right features */}
          <div className="flex flex-col gap-5">
            {features.slice(2, 4).map((f, i) => (
              <div
                key={f.num}
                className={`group relative p-6 rounded-2xl border transition-all duration-500 cursor-pointer ${
                  hovered === i + 2
                    ? "border-[var(--jd-red)]/40 bg-[var(--jd-red)]/[0.06]"
                    : "border-[#F1E7DC] bg-white shadow-[0_4px_16px_rgba(30,41,59,0.05)] hover:border-[var(--jd-orange)]/40"
                } ${shown ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"}`}
                style={{ transitionDelay: shown ? `${400 + (i + 2) * 150}ms` : "0ms" }}
                onMouseEnter={() => setHovered(i + 2)}
                onMouseLeave={() => setHovered(null)}
              >
                <div className="flex items-start gap-4">
                  <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    hovered === i + 2 ? "bg-[var(--jd-red)] text-white" : "bg-[#FFF7ED] text-[#64748B]"
                  }`}>
                    {featureIcons[i + 2]}
                  </div>
                  <div className="flex-1">
                    <span className={`uppercase mb-2 block jd-index transition-colors duration-300 ${
                      hovered === i + 2 ? "text-[var(--jd-red)]" : "text-[#94A3B8]"
                    }`}>{f.num}</span>
                    <h3 className="text-[#1E293B] mb-1.5 jd-card">{f.title}</h3>
                    <p className="text-[#64748B] jd-body">{f.desc}</p>
                    {f.note && <p className="mt-2 text-xs font-medium tracking-wide text-[#94A3B8]">{f.note}</p>}
                  </div>
                </div>
                {/* Active indicator line */}
                <div className={`absolute top-1/2 -translate-y-1/2 left-0 w-0.5 h-8 rounded-full transition-all duration-300 ${
                  hovered === i + 2 ? "bg-[var(--jd-red)] opacity-100" : "bg-transparent opacity-0"
                }`} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {stats && stats.length > 0 && (
        <div className={`relative z-10 max-w-5xl mx-auto mt-12 md:mt-16 lg:mt-24 transition-all duration-700 delay-[800ms] ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#F1E7DC] rounded-2xl bg-white shadow-[0_4px_20px_rgba(30,41,59,0.05)]">
            {stats.map((s, i) => (
              <div key={i} className={`py-7 px-8 text-center ${i < stats.length - 1 ? "lg:border-r border-[#F1E7DC]" : ""} ${i < 2 ? "border-b lg:border-b-0 border-[#F1E7DC]" : ""}`}>
                <strong className="block text-[var(--jd-red)] jd-value">{s.value}</strong>
                <span className="text-[#64748B] mt-1.5 block jd-small">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
