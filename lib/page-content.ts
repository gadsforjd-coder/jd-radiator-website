// Per-locale long-form page content (JSON under content/<page>/<lang>.json).
// A locale whose file is missing falls back to the page's source language.
import faqGuideEn from "../content/faq-guide/en.json";
import brandProtectionZh from "../content/brand-protection/zh.json";

export type FaqGuideContent = typeof faqGuideEn;
export type BrandProtectionContent = typeof brandProtectionZh;

export async function loadFaqGuide(lang: string): Promise<FaqGuideContent> {
  if (lang === "en") return faqGuideEn;
  try {
    return (await import(`../content/faq-guide/${lang}.json`)).default as FaqGuideContent;
  } catch {
    return faqGuideEn;
  }
}

export async function loadBrandProtection(lang: string): Promise<BrandProtectionContent> {
  if (lang === "zh") return brandProtectionZh;
  try {
    return (await import(`../content/brand-protection/${lang}.json`)).default as BrandProtectionContent;
  } catch {
    return brandProtectionZh;
  }
}
