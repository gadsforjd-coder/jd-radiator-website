"use client";

import { useState, useEffect, useRef, useId } from "react";
import {
  OTHER_FACTOR,
  countryName,
  searchCountries,
  PRIORITY_COUNTRIES,
  countriesAzNonPriority,
  COUNTRIES,
  compareCountries,
  type Country,
} from "@/lib/countries";
import { dialCodeFor } from "@/lib/dial-codes";
import { afterEdit, afterEscape } from "@/lib/picker-selection";

// Searchable country combobox shared by the calculator, the per-product sizing
// widget, the contact form and the product quick-inquiry form. value=null means
// "Other" / none. Behaviour: prefix-first multilingual search, click select,
// keyboard (Arrow/Enter/Escape), click-outside close.
//
// ── Input model (rewritten 2026-12-01, Lu/店小二 editability+IME round) ────────
// ONE text state drives the input at all times. The old model swapped the
// input's value source on open/close (`open ? query : countryName(value)`),
// which had two fatal consequences:
//   • focusing a committed field visually wiped it in one step (the "whole
//     country vanishes on one backspace" / "can't delete it at all" reports —
//     the display emptied but the committed value silently survived), and
//   • IME composition was swallowed entirely: React force-reset the DOM to the
//     other value source mid-composition, so mobile-keyboard input appeared
//     frozen (Lu's phone-IME report) and committed duplicate letters before.
// Now:
//   • the input is controlled by `text` and NOTHING else; every onChange
//     mirrors the DOM verbatim (composition included), so React never resets
//     the field mid-composition — no freeze, no duplicate letters, and no
//     composition-event special-casing is needed at all;
//   • a committed country shows its name in the box and edits it char-by-char
//     exactly like hand-typed text, IDENTICALLY for every source of selection
//     (clicked, enter-locked, dial-code reverse lookup, IP preselect);
//   • any real edit while a country is committed invalidates the selection
//     (onChange(null)) — display and committed value can never diverge;
//   • closing without a pick snaps the text back to the committed name (or
//     empty), so a half-typed query never masquerades as a selection;
//   • Escape cancels an edit: if the user typed over a committed country,
//     that country is restored (not cleared). Leaving the field any other
//     way keeps the invalidation. Rules live in lib/picker-selection.ts.
//
// Dropdown layout (鲁总 2026-12-01; refined 店小二 2026-12-01):
//   • not editing → a labeled "常用" (priority) group pinned at the top, then
//     the rest A–Z by English name (常用 NOT repeated), then "Other".
//   • editing     → only the matches (1 char → English-name prefixes only;
//     2+ chars → full prefix-first ranking). "Other" shows only if the query
//     actually refers to "other"/"其他". The 常用 group is NOT mixed in.
//   • the A–Z list and same-rank search results are ordered by the country
//     name in the PAGE language (zh pinyin, ru/mn Cyrillic, es Spanish).
//
// mode="dial" (contact form phone field, 珊 2026-12-16): the same combobox used
// as a "country + calling code" picker. Rows show the name with "+code" on the
// right, the committed text reads "+7 Kazakhstan", typing digits ("7", "+86")
// filters by calling code, and there is no "Other" row (every listed country
// has a code). value=null simply means "no code chosen yet".
export default function CountryPicker({
  value,
  onChange,
  locale,
  dict,
  className,
  showFactor = true,
  id,
  mode = "country",
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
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
  mode?: "country" | "dial";
  // Accessible name when there is no visible <label htmlFor={id}>.
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}) {
  const dial = mode === "dial";
  // Text shown in the box for a committed country.
  const label = (c: Country) => {
    const name = countryName(c, locale);
    const dc = dial ? dialCodeFor(c.code) : "";
    return dc ? `+${dc} ${name}` : name;
  };
  // The single source of truth for what the <input> shows.
  const [text, setText] = useState(value ? label(value) : "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  // Has the user edited the text since the box was focused / a pick was made?
  // Decides browse mode (常用 + A–Z) vs. filtered search results.
  const [edited, setEdited] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const focusedRef = useRef(false);
  const lastValueRef = useRef<Country | null>(value);
  // The committed country the user is typing over; Escape brings it back.
  const restoreRef = useRef<Country | null>(null);
  // ids for aria-controls / aria-activedescendant (audit F1-P1-14).
  const uid = useId();
  const listId = `${uid}-list`;
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const listRef = useRef<HTMLUListElement | null>(null);

  // Reflect EXTERNAL `value` changes into the text (dial-code reverse lookup,
  // candidate pill, IP preselect, form reset). Two deliberate exceptions:
  //   • our own invalidation while the user is typing (value→null, focused):
  //     keep their text — resetting it would wipe the query mid-keystroke;
  //   • value→null while focused for any reason: same.
  useEffect(() => {
    if (value === lastValueRef.current) return;
    lastValueRef.current = value;
    if (value) {
      restoreRef.current = null;
      setText(label(value));
      setEdited(false);
    } else if (!focusedRef.current) {
      setText("");
      setEdited(false);
    }
  }, [value, locale]);

  // Close the dropdown when clicking outside the combobox.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        closeAndSnap();
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, value, locale]);

  // Close the dropdown and snap the text back to the committed truth: the
  // committed country's name, or empty when nothing is committed. A half-typed
  // query ("ukr") therefore never lingers to look like a selection (and the
  // pre-rewrite behaviour of "blur without pick → box empty" is preserved).
  function closeAndSnap() {
    restoreRef.current = null; // leaving without Escape: invalidation stands
    setOpen(false);
    setEdited(false);
    setText(value ? label(value) : "");
  }

  const searching = edited && text.trim().length > 0;

  // Rows shown in the dropdown.
  //   searching  → prefix-ranked matches only (no 常用 group).
  //   browse     → 常用 group pinned on top, then A–Z EXCLUDING the 常用 ones
  //                (they are not shown twice — 店小二 2026-12-01). `displayRows`
  //                is the FLAT selectable list in exact render order; keyboard
  //                navigation and `active` operate on it.
  const azRows = countriesAzNonPriority(locale);
  const digitQuery = dial ? text.trim().replace(/^\+/, "") : "";
  const displayRows: Country[] = searching
    ? dial && /^\d+$/.test(digitQuery)
      ? searchByDialCode(digitQuery, locale)
      : searchCountries(text, locale)
    : [...PRIORITY_COUNTRIES, ...azRows];

  // Whether to show the trailing "Other" catch-all row. Only when browsing OR
  // the query genuinely refers to "other"/"其他" — never as permanent filler
  // under real search results (店小二 2026-12-01).
  const q = text.trim().toLowerCase();
  const showOther =
    !dial && (!searching || "other".startsWith(q) || "其他".startsWith(text.trim()));

  // The user edited the input (typing, backspace, IME — anything). Mirror the
  // DOM into state verbatim and invalidate a committed selection: from here on
  // nothing is committed until a REAL pick, so what is shown and what would be
  // submitted can never diverge.
  function editText(next: string) {
    setText(next);
    setEdited(true);
    setOpen(true);
    setActive(0);
    restoreRef.current = afterEdit({ value, restore: restoreRef.current }).restore;
    if (value !== null) onChange(null);
  }

  function select(c: Country | null) {
    onChange(c);
    lastValueRef.current = c; // our own change — the sync effect need not react
    restoreRef.current = null;
    setText(c ? label(c) : "");
    setEdited(false);
    setOpen(false);
    setActive(0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // An IME composition in progress owns the keyboard: Enter confirms the
    // composed text and arrows move through IME candidates. Treating that
    // Enter as a dropdown pick selected the first row — with a Chinese IME,
    // typing "C" + Enter auto-locked Russia (珊 2026-12-01). keyCode 229 is
    // the legacy "composition key" signal some browsers/IMEs send instead.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    // Escape must work even with zero matches (audit F1-P1-14: it used to
    // be swallowed by the early return below).
    // Typing over a committed country and pressing Escape restores it.
    if (e.key === "Escape") {
      if (open) e.preventDefault();
      const next = afterEscape({ value, restore: restoreRef.current });
      if (next.value !== value) select(next.value);
      else closeAndSnap();
      return;
    }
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
    }
  }

  // Keep the keyboard-active row scrolled into view.
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  const rowCount = displayRows.length + (showOther ? 1 : 0);

  const selectCls = className ?? "w-full p-3 border border-gray-300 rounded bg-white";

  // "常用" group header label, localized, with an inline fallback so callers that
  // only pass the two required dict keys still get a sensible header.
  const frequentLabel =
    dict.countryFrequent ??
    (locale === "zh"
      ? "常用"
      : locale === "ru"
        ? "Частые"
        : locale === "mn"
          ? "Түгээмэл"
          : locale === "es"
            ? "Frecuentes"
            : "Frequent");

  // Shared row renderer so the 常用 group and the A–Z list look identical.
  function renderRow(c: Country, flatIndex: number) {
    return (
      <li
        key={c.code}
        id={optionId(flatIndex)}
        data-idx={flatIndex}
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
        {dial && (
          <span className="text-gray-500 text-xs whitespace-nowrap tabular-nums">+{dialCodeFor(c.code)}</span>
        )}
        {showFactor && !dial && (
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
        aria-controls={listId}
        aria-activedescendant={open && active < rowCount ? optionId(active) : undefined}
        aria-autocomplete="list"
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy}
        autoComplete="off"
        value={text}
        placeholder={dict.countrySearchPlaceholder}
        onFocus={() => {
          focusedRef.current = true;
          setOpen(true);
          setEdited(false); // browse mode until they actually type
          setActive(0);
        }}
        onBlur={() => {
          // Row clicks preventDefault on mousedown, so focus never leaves the
          // input for an in-dropdown pick — a blur here is a real focus exit
          // (tab away / tap elsewhere): close and snap to the committed truth.
          focusedRef.current = false;
          closeAndSnap();
        }}
        onChange={(e) => editText(e.target.value)}
        onKeyDown={onKeyDown}
        className={`ym-disable-keys ${selectCls}`}
      />
      {open && rowCount > 0 && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          className="absolute z-20 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-white border border-gray-300 rounded shadow-lg"
        >
          {searching ? (
            // Searching: flat, prefix-ranked matches (no 常用 group).
            displayRows.map((c, i) => renderRow(c, i))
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
              {azRows.map((c, i) =>
                renderRow(c, PRIORITY_COUNTRIES.length + i),
              )}
            </>
          )}
          {/* "Other" catch-all — only when browsing (empty box) or the query
              genuinely refers to "other"/"其他", never as filler under real
              search matches. */}
          {showOther && (
            <li
              id={optionId(displayRows.length)}
              data-idx={displayRows.length}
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

// Dial-mode search by calling code: countries whose code starts with the typed
// digits; exact code matches first ("7" → Russia, Kazakhstan before +76x…),
// then by name in the page language.
function searchByDialCode(digits: string, locale: string): Country[] {
  return COUNTRIES.filter((c) => dialCodeFor(c.code).startsWith(digits)).sort(
    (a, b) =>
      Number(dialCodeFor(b.code) === digits) - Number(dialCodeFor(a.code) === digits) ||
      dialCodeFor(a.code).length - dialCodeFor(b.code).length ||
      compareCountries(a, b, locale),
  );
}
