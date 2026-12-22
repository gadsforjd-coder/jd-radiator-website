import type { Locale } from "./i18n";

const dictionaries = {
  en: () => import("../dictionaries/en.json").then((m) => m.default),
  ru: () => import("../dictionaries/ru.json").then((m) => m.default),
  mn: () => import("../dictionaries/mn.json").then((m) => m.default),
  es: () => import("../dictionaries/es.json").then((m) => m.default),
  zh: () => import("../dictionaries/zh.json").then((m) => m.default),
};

// The English dictionary is the canonical shape. `heroSlides` is optional so
// locales that have not yet been given the extra hero-carousel slides (e.g. zh)
// still satisfy the type; the homepage guards against its absence at runtime.
type EnDictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;
// hero.advantages exists only in zh/en/mn (es/ru brand leads are full sentences).
export type Dictionary = Omit<EnDictionary, "heroSlides" | "hero"> &
  Partial<Pick<EnDictionary, "heroSlides">> & {
    hero: Omit<EnDictionary["hero"], "advantages"> & { advantages?: string[] };
  };

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  // Runtime guard (audit F6-P1-12): `locale` usually comes from a URL segment
  // cast to Locale, so an unknown value must not crash with "not a function".
  // Callers 404 unknown locales first; this is the last line of defence.
  const load = Object.prototype.hasOwnProperty.call(dictionaries, locale)
    ? dictionaries[locale]
    : dictionaries.en;
  return load();
}
