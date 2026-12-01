"use client";

import { useState, useEffect, useRef } from "react";
import {
  OTHER_FACTOR,
  countryName,
  searchCountries,
  PRIORITY_COUNTRIES,
  COUNTRIES_AZ,
  COUNTRIES_AZ_NON_PRIORITY,
  type Country,
} from "@/lib/countries";

// Searchable country combobox shared by the calculator, the per-product sizing
// widget, the contact form and the product quick-inquiry form. value=null means
// "Other" / none. Behaviour: prefix-first multilingual search, click select,
// keyboard (Arrow/Enter/Escape), click-outside close.
//
// Dropdown layout (鲁总 2026-12-01; refined 店小二 2026-12-01):
//   • search box EMPTY  → a labeled "常用" (priority) group pinned at the top,
//     then the rest of the country list A–Z by English name (the 常用 ones are
//     NOT repeated in A–Z), then "Other".
//   • search box TYPED  → only the matches (1 char → English-name prefixes only;
//     2+ chars → full prefix-first ranking). "Other" shows only if the query
//     actually refers to "other"/"其他". The 常用 group is NOT mixed into results.
export default function CountryPicker({
  value,
  onChange,
  locale,
  dict,
  className,
  showFactor = true,
  id,
}: {
  value: Country | null;
  onChange: (c: Country | null) => void;
  locale: string;
  // Needs at least countrySearchPlaceholder + countryOther. countryFrequent is
  // optional (the "常用" group header) and falls back to a localized default, so
  // existing callers that don't pass it keep working.
  dict: Record<string, string>;
  className?: string;
  // The calculator/sizer show the climate sizing ×factor next to each country.
  // Contact/quick inquiry forms use the same searchable picker purely to capture
  // the country, so they pass showFactor={false} to hide the ×factor badges.
  showFactor?: boolean;
  id?: string; // optional input id, so a <label htmlFor> can target it
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement | null>(null);
  // True while an IME composition is in progress (mobile/keyboards that compose,
  // e.g. autocorrect/suggestion bars). Without this guard the controlled `value`
  // can be re-applied mid-composition and the IME re-commits the composing
  // character, producing a trailing duplicate letter ("RussiaR", "UkraineC").
  const composingRef = useRef(false);

  // Close the dropdown when clicking outside the combobox.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Is the user actively searching? (vs. the box being empty / just focused)
  const searching = query.trim().length > 0;

  // Rows shown in the dropdown.
  //   searching  → prefix-ranked matches only (no 常用 group).
  //   not search → labeled 常用 group header, then the A–Z list.
  // `rows` is the FLAT list of selectable countries, in the exact order they are
  // rendered — keyboard navigation and the `active` index operate on this.
  const rows: Country[] = searching ? searchCountries(query) : COUNTRIES_AZ;
  // When the box is empty we render a 常用 group ABOVE the A–Z list; those rows
  // come first in the flat list so arrow-key order matches the visual order. The
  // A–Z portion EXCLUDES the 常用 countries (COUNTRIES_AZ_NON_PRIORITY) so they
  // are not shown twice — once pinned, once in A–Z (店小二 2026-12-01). Search is
  // unaffected: searchCountries() still covers every country.
  const displayRows: Country[] = searching
    ? rows
    : [...PRIORITY_COUNTRIES, ...COUNTRIES_AZ_NON_PRIORITY];

  // Whether to show the trailing "Other" catch-all row. Only when the box is
  // empty (browse mode) OR the query genuinely refers to "other"/"其他" — never
  // as permanent filler under real search results (店小二 2026-12-01). So typing
  // "C" lists only C-countries, with no stray "Other" at the bottom.
  const q = query.trim().toLowerCase();
  const showOther =
    !searching || "other".startsWith(q) || "其他".startsWith(query.trim());

  // ───────────────────────────────────────────────────────────────────────
  // [HIGH-PRIORITY — data integrity] Keep the SELECTED value and the DISPLAYED
  // value from ever diverging.
  //
  // Root cause of the old desync: the picker only ever told the parent about a
  // change on an explicit pick. So after selecting (say) Russia, if the user
  // re-opened the box and cleared/edited the text, the field LOOKED empty but
  // the parent's `value` was still Russia — the form could then submit a country
  // the user did not pick.
  //
  // Fix: the moment the user edits the search text while a country is selected,
  // we INVALIDATE that selection (onChange(null)). From then on nothing is
  // committed until the user makes a REAL pick. Because the input shows `query`
  // whenever it is non-empty (see `value=` below) and the committed value is
  // null until a pick, what is shown and what is committed can never diverge.
  // ───────────────────────────────────────────────────────────────────────
  function editQuery(next: string) {
    setQuery(next);
    setOpen(true);
    setActive(0);
    // Any edit to the search text invalidates a previously-selected country, so
    // a stale selection can never survive behind an edited/cleared field.
    if (value !== null) onChange(null);
  }

  function select(c: Country | null) {
    onChange(c);
    setQuery("");
    setOpen(false);
    setActive(0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // Total rows = selectable countries + the trailing "Other" option (only
    // present when `showOther`).
    const total = displayRows.length + (showOther ? 1 : 0);
    if (total === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % total);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i - 1 + total) % total);
    } else if (e.key === "Enter") {
      if (!open) return;
      e.preventDefault();
      if (active < displayRows.length) select(displayRows[active]);
      else if (showOther) select(null); // "Other"
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const selectCls = className ?? "w-full p-3 border border-gray-300 rounded bg-white";

  // Displayed text. While open we show whatever is in the search box; while
  // closed we show the committed country's name (or empty). Because editQuery()
  // nulls out a stale selection, an open+non-empty box never hides a different
  // committed value — the two are always consistent.
  const inputValue = open ? query : value ? countryName(value, locale) : "";

  // "常用" group header label, localized, with an inline fallback so callers that
  // only pass the two required dict keys still get a sensible header.
  const frequentLabel =
    dict.countryFrequent ??
    (locale === "zh" ? "常用" : locale === "ru" ? "Частые" : "Frequent");

  // Shared row renderer so the 常用 group and the A–Z list look identical.
  function renderRow(c: Country, flatIndex: number) {
    return (
      <li
        key={c.code}
        role="option"
        aria-selected={value?.code === c.code}
        onMouseDown={(e) => {
          e.preventDefault();
          select(c);
        }}
        onMouseEnter={() => setActive(flatIndex)}
        className={`flex justify-between items-center gap-3 px-3 py-2 cursor-pointer text-sm ${
          flatIndex === active ? "bg-[#FFF7ED]" : ""
        } ${value?.code === c.code ? "font-semibold" : ""}`}
      >
        <span>{countryName(c, locale)}</span>
        {showFactor && (
          <span className="text-gray-400 text-xs whitespace-nowrap">×{c.factor.toFixed(2)}</span>
        )}
      </li>
    );
  }

  return (
    <div className="relative" ref={boxRef}>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        value={inputValue}
        placeholder={dict.countrySearchPlaceholder}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          // Composition finished — commit the final composed text once, so the
          // controlled value matches the DOM without re-entering it mid-compose.
          composingRef.current = false;
          editQuery(e.currentTarget.value);
        }}
        onChange={(e) => {
          // While the IME is composing, skip ALL state updates — any re-render
          // re-applies the controlled `value` (the stale query) mid-composition,
          // which makes the IME re-commit the last character (the duplicate
          // letter: "RussiaR", "UkraineC"). `onCompositionEnd` commits the
          // final composed text afterward.
          if (composingRef.current) return;
          editQuery(e.target.value);
        }}
        onKeyDown={onKeyDown}
        className={selectCls}
      />
      {open && (
        <ul
          role="listbox"
          className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-white border border-gray-300 rounded shadow-lg"
        >
          {searching ? (
            // Searching: flat, prefix-ranked matches (no 常用 group).
            rows.map((c, i) => renderRow(c, i))
          ) : (
            <>
              {/* 常用 group — labeled and pinned at the top. */}
              {PRIORITY_COUNTRIES.length > 0 && (
                <li
                  role="presentation"
                  aria-hidden="true"
                  className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400 select-none"
                >
                  {frequentLabel}
                </li>
              )}
              {PRIORITY_COUNTRIES.map((c, i) => renderRow(c, i))}
              {/* Divider between 常用 and the full A–Z list. */}
              {PRIORITY_COUNTRIES.length > 0 && (
                <li
                  role="presentation"
                  aria-hidden="true"
                  className="border-t border-gray-100 my-1"
                />
              )}
              {/* Full list, A–Z by English name, EXCLUDING the 常用 countries
                  (they are pinned above — no duplicates). Flat indices continue
                  after the priority group so keyboard nav stays in visual order. */}
              {COUNTRIES_AZ_NON_PRIORITY.map((c, i) =>
                renderRow(c, PRIORITY_COUNTRIES.length + i),
              )}
            </>
          )}
          {/* "Other" catch-all — only when browsing (empty box) or the query
              genuinely refers to "other"/"其他", never as filler under real
              search matches. */}
          {showOther && (
            <li
              role="option"
              aria-selected={value === null}
              onMouseDown={(e) => {
                e.preventDefault();
                select(null);
              }}
              onMouseEnter={() => setActive(displayRows.length)}
              className={`flex justify-between items-center gap-3 px-3 py-2 cursor-pointer text-sm border-t border-gray-100 ${
                active === displayRows.length ? "bg-[#FFF7ED]" : ""
              } ${value === null ? "font-semibold" : ""}`}
            >
              <span>{dict.countryOther}</span>
              {showFactor && (
                <span className="text-gray-400 text-xs whitespace-nowrap">×{OTHER_FACTOR.toFixed(2)}</span>
              )}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
