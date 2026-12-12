// Display / language-selector order: English - Chinese - Russian - Mongolian - Spanish
export const locales = ["en", "zh", "ru", "mn", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isValidLocale(lang: string): lang is Locale {
  return locales.includes(lang as Locale);
}

const REGION_HREFLANG: Record<string, string[]> = {
  ru: ["ru-RU", "ru-BY", "ru-KZ", "ru-KG", "ru-UZ"],
  mn: ["mn-MN"],
  zh: ["zh-CN"],
};

/**
 * hreflang alternates for Next metadata: en/ru/mn/es plus x-default
 * (x-default points at the English version).
 * `path` is the locale-less path, e.g. "" or "/products/jd50f".
 */
export function languageAlternates(path: string): Record<string, string> {
  const BASE_URL = "https://jdradiator.com";
  return {
    ...Object.fromEntries(locales.map((l) => [l, `${BASE_URL}/${l}${path}`])),
    // Region targeting per language (珊 12-12): Yandex Webmaster's site region is
    // one value per host, so per-language regions are signalled via hreflang.
    ...Object.fromEntries(
      Object.entries(REGION_HREFLANG).flatMap(([l, codes]) =>
        (locales as readonly string[]).includes(l)
          ? codes.map((c) => [c, `${BASE_URL}/${l}${path}`])
          : [],
      ),
    ),
    "x-default": `${BASE_URL}/en${path}`,
  };
}
