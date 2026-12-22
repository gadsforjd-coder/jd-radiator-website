"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";

// Mobile-only navigation. The desktop <nav> in layout.tsx is `hidden lg:flex`,
// so below the lg breakpoint there was no way to reach the nav links from the
// top bar (only the footer had them). This renders a hamburger button (shown
// only below lg) that opens a full-width dropdown panel with the same links.
type NavLabels = {
  products: string;
  about: string;
  credentials: string;
  cases: string;
  documents: string;
  faq: string;
  blog: string;
  contact: string;
  calculator: string;
  support: string;
  company: string;
};

// `wide` locales (RU/MN) keep the hamburger up to 2xl because their long nav
// labels overflow the desktop row all the way through xl (verified: RU still
// clips at 1280); other locales collapse to the hamburger at lg.
export function MobileNav({ locale, nav, wide = false }: { locale: Locale; nav: NavLabels; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close the menu whenever the route changes (after a link tap).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on outside click.
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Same grouping as the desktop nav (owner 12-22): group headings are plain labels, sub-links indented.
  type Item = { href: string; label: string; sub?: boolean } | { heading: string };
  const links: Item[] = [
    { href: `/${locale}/products`, label: nav.products },
    { href: `/${locale}/cases`, label: nav.cases },
    { heading: nav.support },
    { href: `/${locale}/documents`, label: nav.documents, sub: true },
    { href: `/${locale}/faq`, label: nav.faq, sub: true },
    { href: `/${locale}/calculator`, label: nav.calculator, sub: true },
    { heading: nav.about },
    { href: `/${locale}/about`, label: nav.company, sub: true },
    { href: `/${locale}/credentials`, label: nav.credentials, sub: true },
    { href: `/${locale}/blog`, label: nav.blog, sub: true },
    { href: `/${locale}/contact`, label: nav.contact },
  ];

  return (
    <div ref={ref} className={`${wide ? "2xl:hidden" : "lg:hidden"} relative`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Menu"
        aria-expanded={open}
        className="w-11 h-11 flex items-center justify-center rounded-full border border-[var(--jd-red)] text-[var(--jd-red)] hover:bg-[var(--jd-red)]/5 transition-colors"
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        )}
      </button>
      {open && (
        <div className="fixed left-0 right-0 top-[96px] bg-white border-b border-[#F1E7DC] shadow-[0_12px_24px_rgba(30,41,59,0.08)] z-50 max-h-[calc(100vh-96px)] overflow-y-auto">
          <nav className="flex flex-col py-2 px-6">
            {links.map((l) =>
              "heading" in l ? (
                <div key={`h-${l.heading}`} className="pt-4 pb-1.5 text-[#1E293B]/45 jd-meta uppercase tracking-wider">
                  {l.heading}
                </div>
              ) : (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`${l.sub ? "pl-4 py-3" : "py-3.5"} border-b border-[#F1E7DC] last:border-b-0 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] transition-colors`}
                >
                  {l.label}
                </Link>
              ),
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
