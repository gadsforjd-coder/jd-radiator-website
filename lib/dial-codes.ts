// International dialing codes keyed to the `code` values in lib/countries.ts.
// Used by the contact form to auto-fill `dial_code` when a country is selected.
// Static data, no paid service — covers Jiuding's export markets (the same
// set as COUNTRIES) plus an "other" fallback. If a country has no entry the
// dial code is simply left blank and the user can type one.
//
// `cnNorth` maps to +86 (China). Values are the E.164 country calling codes
// WITHOUT the leading "+" (the UI renders the "+").

export const DIAL_CODES: Record<string, string> = {
  mn: "976",
  ru: "7",
  kz: "7",
  by: "375",
  ua: "380",
  kg: "996",
  uz: "998",
  tj: "992",
  tm: "993",
  fi: "358",
  no: "47",
  se: "46",
  is: "354",
  ca: "1",
  ee: "372",
  lv: "371",
  lt: "370",
  cnNorth: "86",
  pl: "48",
  cz: "420",
  sk: "421",
  ro: "40",
  hu: "36",
  bg: "359",
  ge: "995",
  am: "374",
  az: "994",
  md: "373",
  de: "49",
  gb: "44",
  fr: "33",
  nl: "31",
  be: "32",
  at: "43",
  ch: "41",
  dk: "45",
  us: "1",
  jp: "81",
  kr: "82",
  tr: "90",
  rs: "381",
  hr: "385",
  si: "386",
  lu: "352",
  ie: "353",
  it: "39",
  es: "34",
  pt: "351",
  gr: "30",
  ir: "98",
  iq: "964",
};

// Lookup helper: returns the dial code (no "+") for a country code, or "".
export function dialCodeFor(countryCode: string | null | undefined): string {
  if (!countryCode) return "";
  return DIAL_CODES[countryCode] ?? "";
}

// Reverse lookup: given a dial code (with or without a leading "+"/spaces),
// return every country code that shares it. Multiple codes are common and are
// NOT disambiguated here — e.g. "7" → ["ru","kz"], "1" → ["ca","us"]. The caller
// decides: single hit → auto-select; multiple → let the user choose. Returns []
// for an unknown/empty code. Results are ordered by DIAL_CODES declaration order
// (stable), which happens to front the primary market (ru before kz, ca/us left
// as-is) — callers that care about order can re-sort.
export function countriesForDialCode(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const code = raw.replace(/[^\d]/g, ""); // strip "+", spaces, etc.
  if (!code) return [];
  return Object.entries(DIAL_CODES)
    .filter(([, dc]) => dc === code)
    .map(([cc]) => cc);
}
