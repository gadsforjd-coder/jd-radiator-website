"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect, useId } from "react";
import type { Locale } from "@/lib/i18n";
import { locales } from "@/lib/i18n";
import { switchLocaleHref } from "@/lib/lang-switch";

const labels: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  mn: "Монгол",
  es: "Español",
  zh: "中文",
};

// Language menu. Entries are real links (crawlable alternates, open-in-new-tab
// works, keyboard reachable). On click the target also carries the controlled
// context of the current page — ?mode=watts, a plain-text ?msg on /contact and
// a simple #anchor (audit B04 / F5-P1-09 / F5-P1-10; see lib/lang-switch.ts).
export function LangSwitcher({ current, label = "Language" }: { current: Locale; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const pathname = usePathname() || `/${current}`;
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function onPick(e: React.MouseEvent<HTMLAnchorElement>, locale: Locale) {
    // Let modified clicks (new tab / window) use the plain href.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(false);
    router.push(switchLocaleHref(window.location.pathname, window.location.search, window.location.hash, locale));
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${label}: ${labels[current]}`}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-bold border border-[var(--jd-red)] text-[var(--jd-red)] hover:bg-[var(--jd-red)]/5 transition-colors"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current opacity-70" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
        {current.toUpperCase()}
        <svg viewBox="0 0 12 12" className={`w-3 h-3 fill-current transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>
      </button>
      {open && (
        <ul
          id={menuId}
          aria-label={label}
          className="absolute right-0 top-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden min-w-[160px] z-50"
        >
          {locales.map((l) => (
            <li key={l}>
              <a
                href={switchLocaleHref(pathname, "", "", l)}
                hrefLang={l}
                lang={l}
                aria-current={l === current ? "true" : undefined}
                onClick={(e) => onPick(e, l)}
                className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors flex items-center justify-between ${
                  l === current
                    ? "bg-[var(--jd-red)]/5 text-[var(--jd-red)]"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span>{labels[l]}</span>
                <span className="text-xs text-gray-400 font-bold">{l.toUpperCase()}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
