"use client";

import { useId, useState } from "react";

/**
 * Home-page lists whose descriptions used to appear on hover only, so touch
 * users never saw them. Each item is now a disclosure button (click/tap
 * toggles, aria-expanded); hover still previews on hover-capable devices
 * (Tailwind v4 hover variants only apply under `@media (hover: hover)`).
 */

type Item = { title: string; desc: string };

export function OemSteps({ items }: { items: (Item & { num: string })[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const baseId = useId();
  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-6 lg:gap-3">
      {items.map((o) => {
        const isOpen = open === o.num;
        const panelId = `${baseId}-oem-${o.num}`;
        return (
          <div key={o.num} data-open={isOpen} className="group flex flex-col items-center text-center">
            <h3 className="mb-2">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : o.num)}
                className="flex flex-col items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--jd-red)] rounded-lg"
              >
                {/* Node circle */}
                <span className="relative block w-24 h-24 mb-5">
                  <span className="absolute inset-0 rounded-full border-2 border-[var(--jd-red)]/30 group-hover:border-[var(--jd-red)] group-data-[open=true]:border-[var(--jd-red)] transition-all duration-500 group-hover:shadow-[0_0_30px_rgba(234,88,12,0.3)] group-data-[open=true]:shadow-[0_0_30px_rgba(234,88,12,0.3)]" />
                  <span className="absolute inset-[6px] rounded-full bg-[#FFF7ED] group-hover:bg-[var(--jd-red)]/10 group-data-[open=true]:bg-[var(--jd-red)]/10 transition-all duration-500 flex items-center justify-center">
                    <span className="text-[var(--jd-red)] text-2xl font-black group-hover:scale-125 group-data-[open=true]:scale-125 transition-transform duration-300">{o.num}</span>
                  </span>
                  <span className="absolute -inset-2 rounded-full border border-[var(--jd-red)]/0 group-hover:border-[var(--jd-red)]/20 group-data-[open=true]:border-[var(--jd-red)]/20 transition-all duration-500 scale-100 group-hover:scale-110 group-data-[open=true]:scale-110" />
                </span>
                <span className="text-base font-bold text-[#1E293B] group-hover:text-[var(--jd-red)] group-data-[open=true]:text-[var(--jd-red)] transition-colors duration-300">{o.title}</span>
              </button>
            </h3>
            <p
              id={panelId}
              className="text-[#64748B] text-xs leading-relaxed max-w-[160px] opacity-0 h-0 overflow-hidden transition-opacity duration-300 group-hover:opacity-100 group-hover:h-auto group-data-[open=true]:opacity-100 group-data-[open=true]:h-auto"
            >
              {o.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function WhyChooseList({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();
  return (
    <div className="space-y-0">
      {items.map((w, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-why-${i}`;
        return (
          <div key={w.title} data-open={isOpen} className="group border-b border-[#F1E7DC] hover:border-[var(--jd-red)]/30 data-[open=true]:border-[var(--jd-red)]/30 transition-all duration-300">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="w-full flex items-center gap-6 lg:gap-10 py-6 text-left cursor-pointer transition-all duration-300 group-hover:pl-4 group-data-[open=true]:pl-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--jd-red)]"
              >
                <span className="text-5xl lg:text-7xl font-black text-[#1E293B]/[0.08] group-hover:text-[var(--jd-red)]/30 group-data-[open=true]:text-[var(--jd-red)]/30 transition-colors duration-300 select-none w-[80px] lg:w-[120px] shrink-0 text-right">0{i + 1}</span>
                <span className="flex-1 min-w-0 block text-xl lg:text-2xl font-bold text-[#1E293B] group-hover:text-[var(--jd-red)] group-data-[open=true]:text-[var(--jd-red)] transition-colors duration-300">{w.title}</span>
                <span aria-hidden="true" className="text-[#1E293B]/15 group-hover:text-[var(--jd-red)]/50 group-data-[open=true]:text-[var(--jd-red)]/50 group-data-[open=true]:rotate-90 transition-all duration-300 text-2xl shrink-0">→</span>
              </button>
            </h3>
            <p
              id={panelId}
              className="pl-[104px] lg:pl-[160px] pr-10 text-[#64748B]/70 text-sm max-h-0 overflow-hidden transition-all duration-500 group-hover:-mt-4 group-hover:max-h-24 group-hover:pb-6 group-hover:pl-[120px] lg:group-hover:pl-[176px] group-hover:text-[#64748B] group-data-[open=true]:-mt-4 group-data-[open=true]:max-h-40 group-data-[open=true]:pb-6 group-data-[open=true]:pl-[120px] lg:group-data-[open=true]:pl-[176px] group-data-[open=true]:text-[#64748B]"
            >
              {w.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}
