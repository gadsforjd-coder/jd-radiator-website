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
  // Global coverage (Kathy 2026-12-01) — same set as lib/countries.ts.
  al: "355", ad: "376", ba: "387", cy: "357", li: "423", mt: "356", mc: "377",
  me: "382", mk: "389", sm: "378", va: "379",
  af: "93", bh: "973", bd: "880", bt: "975", bn: "673", kh: "855", hk: "852",
  mo: "853", tw: "886", in: "91", id: "62", il: "972", jo: "962", kw: "965",
  la: "856", lb: "961", my: "60", mv: "960", mm: "95", np: "977", kp: "850",
  om: "968", pk: "92", ps: "970", ph: "63", qa: "974", sa: "966", sg: "65",
  lk: "94", sy: "963", th: "66", tl: "670", ae: "971", vn: "84", ye: "967",
  dz: "213", ao: "244", bj: "229", bw: "267", bf: "226", bi: "257", cv: "238",
  cm: "237", cf: "236", td: "235", km: "269", cg: "242", cd: "243", ci: "225",
  dj: "253", eg: "20", gq: "240", er: "291", sz: "268", et: "251", ga: "241",
  gm: "220", gh: "233", gn: "224", gw: "245", ke: "254", ls: "266", lr: "231",
  ly: "218", mg: "261", mw: "265", ml: "223", mr: "222", mu: "230", ma: "212",
  mz: "258", na: "264", ne: "227", ng: "234", rw: "250", st: "239", sn: "221",
  sc: "248", sl: "232", so: "252", za: "27", ss: "211", sd: "249", tz: "255",
  tg: "228", tn: "216", ug: "256", zm: "260", zw: "263",
  ag: "1", ar: "54", bs: "1", bb: "1", bz: "501", bo: "591", br: "55",
  cl: "56", co: "57", cr: "506", cu: "53", dm: "1", do: "1", ec: "593",
  sv: "503", gd: "1", gt: "502", gy: "592", ht: "509", hn: "504", jm: "1",
  mx: "52", ni: "505", pa: "507", py: "595", pe: "51", kn: "1", lc: "1",
  vc: "1", sr: "597", tt: "1", uy: "598", ve: "58",
  au: "61", fj: "679", ki: "686", mh: "692", fm: "691", nr: "674", nz: "64",
  pw: "680", pg: "675", ws: "685", sb: "677", to: "676", tv: "688", vu: "678",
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
