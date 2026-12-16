// Open Graph defaults (audit #25). A page-level `openGraph` object REPLACES the
// root layout's one (Next merges metadata shallowly), so every page that set
// its own title/url silently lost og:image, og:site_name and og:type. Pages
// build their openGraph through pageOpenGraph() so those are always present.
import { BASE_URL, SITE_NAME } from "./constants";

export const DEFAULT_OG_IMAGE = {
  url: `${BASE_URL}/assets/logo.png`,
  width: 1000,
  height: 1000,
  alt: SITE_NAME,
};

const OG_LOCALE: Record<string, string> = {
  en: "en_US",
  zh: "zh_CN",
  ru: "ru_RU",
  mn: "mn_MN",
  es: "es_ES",
};

export function ogLocale(lang: string): string {
  return OG_LOCALE[lang] ?? OG_LOCALE.en;
}

type OgImage = { url: string; width?: number; height?: number; alt?: string };

export function pageOpenGraph(o: {
  lang: string;
  url: string;
  title: string;
  description?: string;
  images?: OgImage[];
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
}) {
  const base = {
    title: o.title,
    ...(o.description ? { description: o.description } : {}),
    url: o.url,
    siteName: SITE_NAME,
    locale: ogLocale(o.lang),
    images: o.images && o.images.length > 0 ? o.images : [DEFAULT_OG_IMAGE],
  };
  if (o.type === "article") {
    return {
      ...base,
      type: "article" as const,
      ...(o.publishedTime ? { publishedTime: o.publishedTime } : {}),
      ...(o.modifiedTime ? { modifiedTime: o.modifiedTime } : {}),
    };
  }
  return { ...base, type: "website" as const };
}
