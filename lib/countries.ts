// Heating-market country dataset for the radiator sizing calculator.
// Scope: northern-hemisphere cold/temperate countries that use hydronic
// radiators — Jiuding's main export markets. Not a global list.
//
// `factor` is the climate sizing factor (colder → larger margin). The six
// anchor bands agreed with the client:
//   1.20 extreme cold · 1.10 cold · 1.05 cooler · 1.00 temperate · 0.90 milder
//   "Other" fallback = 1.00
//
// Names carry zh/en/ru. For mn/es page rendering the English name is used as a
// fallback (handled in the UI), so those locales are intentionally not listed.

export type Country = {
  code: string; // ISO-ish short code, also used as React key / stored value
  zh: string;
  en: string;
  ru: string;
  factor: number;
};

export const COUNTRIES: Country[] = [
  // 1.20 — extreme cold
  { code: "mn", zh: "蒙古", en: "Mongolia", ru: "Монголия", factor: 1.2 },

  // 1.10 — cold
  { code: "ru", zh: "俄罗斯", en: "Russia", ru: "Россия", factor: 1.1 },
  { code: "kz", zh: "哈萨克斯坦", en: "Kazakhstan", ru: "Казахстан", factor: 1.1 },
  { code: "by", zh: "白俄罗斯", en: "Belarus", ru: "Беларусь", factor: 1.1 },
  { code: "ua", zh: "乌克兰", en: "Ukraine", ru: "Украина", factor: 1.1 },
  { code: "kg", zh: "吉尔吉斯斯坦", en: "Kyrgyzstan", ru: "Киргизия", factor: 1.1 },
  { code: "uz", zh: "乌兹别克斯坦", en: "Uzbekistan", ru: "Узбекистан", factor: 1.1 },
  { code: "tj", zh: "塔吉克斯坦", en: "Tajikistan", ru: "Таджикистан", factor: 1.1 },
  { code: "tm", zh: "土库曼斯坦", en: "Turkmenistan", ru: "Туркмения", factor: 1.1 },
  { code: "fi", zh: "芬兰", en: "Finland", ru: "Финляндия", factor: 1.1 },
  { code: "no", zh: "挪威", en: "Norway", ru: "Норвегия", factor: 1.1 },
  { code: "se", zh: "瑞典", en: "Sweden", ru: "Швеция", factor: 1.1 },
  { code: "is", zh: "冰岛", en: "Iceland", ru: "Исландия", factor: 1.1 },
  { code: "ca", zh: "加拿大", en: "Canada", ru: "Канада", factor: 1.1 },
  { code: "ee", zh: "爱沙尼亚", en: "Estonia", ru: "Эстония", factor: 1.1 },
  { code: "lv", zh: "拉脱维亚", en: "Latvia", ru: "Латвия", factor: 1.1 },
  { code: "lt", zh: "立陶宛", en: "Lithuania", ru: "Литва", factor: 1.1 },

  // 1.05 — cooler
  // Display name is just "China" — a customer picking a country should not see
  // a region label. The `cnNorth` code / +86 key stay internal; the 1.05 factor
  // is tuned for northern China (Jiuding's domestic heating market), which is
  // the only China record we carry. Aliases keep "china"/"中国" matching it.
  { code: "cnNorth", zh: "中国", en: "China", ru: "Китай", factor: 1.05 },
  { code: "pl", zh: "波兰", en: "Poland", ru: "Польша", factor: 1.05 },
  { code: "cz", zh: "捷克", en: "Czechia", ru: "Чехия", factor: 1.05 },
  { code: "sk", zh: "斯洛伐克", en: "Slovakia", ru: "Словакия", factor: 1.05 },
  { code: "ro", zh: "罗马尼亚", en: "Romania", ru: "Румыния", factor: 1.05 },
  { code: "hu", zh: "匈牙利", en: "Hungary", ru: "Венгрия", factor: 1.05 },
  { code: "bg", zh: "保加利亚", en: "Bulgaria", ru: "Болгария", factor: 1.05 },
  { code: "ge", zh: "格鲁吉亚", en: "Georgia", ru: "Грузия", factor: 1.05 },
  { code: "am", zh: "亚美尼亚", en: "Armenia", ru: "Армения", factor: 1.05 },
  { code: "az", zh: "阿塞拜疆", en: "Azerbaijan", ru: "Азербайджан", factor: 1.05 },
  { code: "md", zh: "摩尔多瓦", en: "Moldova", ru: "Молдавия", factor: 1.05 },

  // 1.00 — temperate
  { code: "de", zh: "德国", en: "Germany", ru: "Германия", factor: 1.0 },
  { code: "gb", zh: "英国", en: "United Kingdom", ru: "Великобритания", factor: 1.0 },
  { code: "fr", zh: "法国", en: "France", ru: "Франция", factor: 1.0 },
  { code: "nl", zh: "荷兰", en: "Netherlands", ru: "Нидерланды", factor: 1.0 },
  { code: "be", zh: "比利时", en: "Belgium", ru: "Бельгия", factor: 1.0 },
  { code: "at", zh: "奥地利", en: "Austria", ru: "Австрия", factor: 1.0 },
  { code: "ch", zh: "瑞士", en: "Switzerland", ru: "Швейцария", factor: 1.0 },
  { code: "dk", zh: "丹麦", en: "Denmark", ru: "Дания", factor: 1.0 },
  { code: "us", zh: "美国", en: "United States", ru: "США", factor: 1.0 },
  { code: "jp", zh: "日本", en: "Japan", ru: "Япония", factor: 1.0 },
  { code: "kr", zh: "韩国", en: "South Korea", ru: "Южная Корея", factor: 1.0 },
  { code: "tr", zh: "土耳其", en: "Turkey", ru: "Турция", factor: 1.0 },
  { code: "rs", zh: "塞尔维亚", en: "Serbia", ru: "Сербия", factor: 1.0 },
  { code: "hr", zh: "克罗地亚", en: "Croatia", ru: "Хорватия", factor: 1.0 },
  { code: "si", zh: "斯洛文尼亚", en: "Slovenia", ru: "Словения", factor: 1.0 },
  { code: "lu", zh: "卢森堡", en: "Luxembourg", ru: "Люксембург", factor: 1.0 },
  { code: "ie", zh: "爱尔兰", en: "Ireland", ru: "Ирландия", factor: 1.0 },

  // 0.90 — milder
  { code: "it", zh: "意大利", en: "Italy", ru: "Италия", factor: 0.9 },
  { code: "es", zh: "西班牙", en: "Spain", ru: "Испания", factor: 0.9 },
  { code: "pt", zh: "葡萄牙", en: "Portugal", ru: "Португалия", factor: 0.9 },
  { code: "gr", zh: "希腊", en: "Greece", ru: "Греция", factor: 0.9 },
  { code: "ir", zh: "伊朗", en: "Iran", ru: "Иран", factor: 0.9 },
  { code: "iq", zh: "伊拉克", en: "Iraq", ru: "Ирак", factor: 0.9 },
];

// Fallback bucket — used when nothing is selected or "Other" is chosen.
export const OTHER_FACTOR = 1.0;

const DISPLAY_LOCALES = new Set(["zh", "en", "ru"]);

// Readable name for a country in the current page language. mn/es fall back to
// the English name (their country names are not maintained separately).
export function countryName(c: Country, locale: string): string {
  if (locale === "zh") return c.zh;
  if (locale === "ru") return c.ru;
  return c.en; // en, mn, es
}

// Resolve an ISO-3166 alpha-2 country code (e.g. the "RU" / "GB" value from
// Vercel's `x-vercel-ip-country` header) to one of our Country records, so the
// contact/quick forms can pre-select the visitor's country. Case-insensitive.
// "CN" maps to our "cnNorth" record (the only China entry we carry). Returns
// null when we don't carry that country (the UI then falls back to no
// pre-selection, which is fine — the field stays user-editable).
export function countryByIso(iso: string | null | undefined): Country | null {
  if (!iso) return null;
  const code = iso.trim().toLowerCase();
  if (!code) return null;
  if (code === "cn") return COUNTRIES.find((c) => c.code === "cnNorth") ?? null;
  return COUNTRIES.find((c) => c.code === code) ?? null;
}

// Extra searchable terms per country code, beyond the zh/en/ru names already
// carried: the ISO code variants, common English alternates, and the local
// Spanish / Mongolian names so a visitor on the es / mn pages can type the name
// in their own language. Only entries that add value over zh/en/ru are listed.
const COUNTRY_ALIASES: Record<string, string[]> = {
  mn: ["mongolia", "монгол", "монгол улс"],
  ru: ["russia", "russian federation", "rf", "rusia", "russie", "rossiya", "орос"],
  kz: ["kazakhstan", "kazajistan", "казахстан"],
  by: ["belarus", "bielorrusia"],
  ua: ["ukraine", "ucrania"],
  kg: ["kyrgyzstan", "kirguistan"],
  uz: ["uzbekistan"],
  fi: ["finland", "finlandia"],
  no: ["norway", "noruega"],
  se: ["sweden", "suecia"],
  is: ["iceland", "islandia"],
  ca: ["canada"],
  ee: ["estonia"],
  lv: ["latvia", "letonia"],
  lt: ["lithuania", "lituania"],
  cnNorth: ["china", "cn", "prc", "northern china", "хятад", "中国", "北方"],
  pl: ["poland", "polonia"],
  cz: ["czech republic", "czechia", "chequia"],
  sk: ["slovakia", "eslovaquia"],
  ro: ["romania", "rumania"],
  hu: ["hungary", "hungria"],
  bg: ["bulgaria"],
  ge: ["georgia"],
  am: ["armenia"],
  az: ["azerbaijan", "azerbaiyan"],
  md: ["moldova", "moldavia"],
  de: ["germany", "deutschland", "alemania"],
  gb: ["uk", "gb", "great britain", "britain", "england", "reino unido", "великобритания", "英格兰", "英"],
  fr: ["france", "francia"],
  nl: ["holland", "netherlands", "paises bajos"],
  be: ["belgium", "belgica"],
  at: ["austria"],
  ch: ["switzerland", "suiza"],
  dk: ["denmark", "dinamarca"],
  us: ["usa", "us", "united states", "united states of america", "america", "estados unidos", "美利坚"],
  jp: ["japan", "japon"],
  kr: ["korea", "south korea", "republic of korea", "corea del sur", "韩"],
  tr: ["turkey", "turkiye", "turquia"],
  rs: ["serbia"],
  hr: ["croatia", "croacia"],
  si: ["slovenia", "eslovenia"],
  lu: ["luxembourg", "luxemburgo"],
  ie: ["ireland", "irlanda"],
  it: ["italy", "italia"],
  es: ["spain", "espana", "españa"],
  pt: ["portugal"],
  gr: ["greece", "grecia"],
  ir: ["iran"],
  iq: ["iraq"],
};

// Normalize for comparison: lowercase + strip diacritics (so "España" matches
// "espana", "Türkiye" matches "turkiye"). Cyrillic / CJK pass through unchanged.
function normalizeTerm(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
}

// Bounded Levenshtein edit distance, for "tolerate a letter or two typed wrong".
// Early-outs when the length gap already exceeds our tolerance.
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= m; i++) {
      const tmp = dp[i];
      dp[i] = Math.min(
        dp[i] + 1,
        dp[i - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = tmp;
    }
  }
  return dp[m];
}

// Fuzzy, multilingual country match. Matches a substring of any name (zh / en /
// ru / Spanish / Mongolian), the ISO code, or a common alias ("uk", "USA",
// "Great Britain", "Россия", "España"), and tolerates one or two mistyped
// letters on queries of 4+ characters. So "ing"→Kingdom, "uk"→United Kingdom,
// "俄"/"Россия"→Russia, "Kazak"/"Kazakstan"→Kazakhstan all resolve.
export function matchesCountry(c: Country, query: string): boolean {
  const q = normalizeTerm(query);
  if (!q) return true;
  const targets = [c.zh, c.en, c.ru, c.code, ...(COUNTRY_ALIASES[c.code] || [])].map(
    normalizeTerm,
  );
  // 1) Substring match — covers partial names, codes, Cyrillic/CJK queries.
  if (targets.some((t) => t.includes(q))) return true;
  // 2) Typo tolerance — only for 4+ char queries, compared token-by-token so a
  //    single mistyped word still matches (≤1 edit short, ≤2 for 7+ chars).
  if (q.length >= 4) {
    const tol = q.length >= 7 ? 2 : 1;
    for (const t of targets) {
      for (const tok of t.split(/\s+/)) {
        if (tok.length >= 3 && editDistance(q, tok) <= tol) return true;
      }
    }
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────
// Ranked search + grouped ordering (added 2026-12-01, 鲁总 feedback)
// ─────────────────────────────────────────────────────────────────────────

// "常用/priority" markets, pinned as a SEPARATE labeled group at the top of the
// dropdown when the search box is empty. Order here is the display order of the
// group (it is NOT re-sorted A–Z — these are curated by business importance).
// Every code MUST exist in COUNTRIES.
export const PRIORITY_CODES: string[] = [
  "ru", // Russia
  "kz", // Kazakhstan
  "by", // Belarus
  "ua", // Ukraine
  "uz", // Uzbekistan
  "kg", // Kyrgyzstan
  "mn", // Mongolia
];

// The priority ("常用") countries, in curated order, for the pinned top group.
export const PRIORITY_COUNTRIES: Country[] = PRIORITY_CODES.map(
  (code) => COUNTRIES.find((c) => c.code === code),
).filter((c): c is Country => Boolean(c));

// The full list sorted A–Z by English name (locale-independent, stable). This
// is the complete searchable set; searchCountries() ranks over all of COUNTRIES.
export const COUNTRIES_AZ: Country[] = [...COUNTRIES].sort((a, b) =>
  a.en.localeCompare(b.en, "en"),
);

// A–Z list with the 常用/priority countries removed, for the empty-state browse
// list ONLY. The priority countries are already pinned in the labeled 常用 group
// above, so showing them again in the A–Z list below is a duplicate (店小二
// 2026-12-01). Search is unaffected — searchCountries() still covers ALL
// countries, so typing "Russia"/"Belarus" still finds the priority ones.
const PRIORITY_CODE_SET = new Set(PRIORITY_CODES);
export const COUNTRIES_AZ_NON_PRIORITY: Country[] = COUNTRIES_AZ.filter(
  (c) => !PRIORITY_CODE_SET.has(c.code),
);

// Match strength for a country against a query. Higher = better; 0 = no match.
// Ranking (highest first):
//   4  English name starts with the query (prefix)   → "S" surfaces Serbia…
//   3  an English alias starts with the query        → "uk" → United Kingdom
//   2  a zh/ru/alias/code name STARTS with the query  → "Рос" → Russia
//   1  substring hit anywhere (incl. CJK/Cyrillic)    → "俄"/"ing"→Kingdom
//   0  no direct hit (typo tolerance handled separately, ranks just below 1)
// Prefix (4/3/2) always beats substring (1), so typing one letter surfaces the
// countries whose NAME begins with that letter, not every substring coincidence
// (this is why a lone "C" no longer wrongly pulls up Ukraine via "ucrania").
function matchStrength(c: Country, q: string): number {
  if (!q) return 0;
  const en = normalizeTerm(c.en);
  if (en.startsWith(q)) return 4;

  const aliases = (COUNTRY_ALIASES[c.code] || []).map(normalizeTerm);
  // An ASCII/Latin alias prefix (e.g. "uk", "usa") is nearly as strong as the
  // English name prefix.
  if (aliases.some((a) => /^[a-z]/.test(a) && a.startsWith(q))) return 3;

  // Prefix on the localized names (zh/ru) or the ISO code / remaining aliases.
  const otherNames = [c.zh, c.ru, c.code, ...aliases].map(normalizeTerm);
  if (otherNames.some((t) => t.startsWith(q))) return 2;

  // Substring anywhere — last resort, covers partial / CJK / Cyrillic queries.
  const all = [en, ...otherNames];
  if (all.some((t) => t.includes(q))) return 1;

  return 0;
}

// Ranked, de-duplicated search result for the dropdown. Prefix matches rank
// ABOVE substring matches; within the same rank, results are ordered A–Z by
// English name so the list is stable and scannable. Typo tolerance (the old
// bounded edit-distance) is kept but ranked BELOW every direct hit, so a clean
// prefix match is never buried under a fuzzy one. Returns [] for queries that
// match nothing (the UI then shows only the "Other" row).
//
// Match breadth scales with query length (店小二 2026-12-01):
//   • exactly 1 char  → ONLY English-NAME prefix matches (rank 4). A lone "C"
//     then surfaces Canada/Croatia/Czechia and nothing else — no alias/code/
//     substring leakage (Switzerland via "ch", United States via "usa", etc.).
//   • 2+ chars        → full ranking (english prefix > alias prefix > localized/
//     code prefix > substring > fuzzy), as before.
export function searchCountries(query: string): Country[] {
  const q = normalizeTerm(query);
  if (!q) return COUNTRIES_AZ;

  const singleChar = q.length === 1;

  const scored: { c: Country; rank: number }[] = [];
  for (const c of COUNTRIES) {
    let rank: number;
    if (singleChar) {
      // One letter: English-name prefix only, nothing else — keeps the list
      // tight and relevant (only countries whose name begins with that letter).
      rank = normalizeTerm(c.en).startsWith(q) ? 4 : 0;
    } else {
      rank = matchStrength(c, q);
      // Fuzzy fallback: only when there is no direct hit AND the query is long
      // enough to be a real (mistyped) word — never for 1–3 char queries, so a
      // single letter can never fuzzy-match an unrelated country.
      if (rank === 0 && q.length >= 4 && matchesCountry(c, q)) rank = 0.5;
    }
    if (rank > 0) scored.push({ c, rank });
  }

  scored.sort(
    (a, b) => b.rank - a.rank || a.c.en.localeCompare(b.c.en, "en"),
  );
  return scored.map((s) => s.c);
}

export { DISPLAY_LOCALES };
