// ============================================================================
// 隐私政策 (Privacy Policy) — all 5 locales. Owner 珊 approved G2 (2026-12-16).
// FRAMEWORK ONLY: body text is a placeholder until 店小二 delivers the final
// copy (Chinese reviewed by 珊 first, then each locale). While PLACEHOLDER is
// true the page is noindex and NOT in the sitemaps — flip it to false and add
// /privacy to scripts/generate-sitemaps.mjs when the real text lands.
// ============================================================================

import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { isValidLocale, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { privacyText } from "@/components/PrivacyConsent";

const PLACEHOLDER = true;

type Section = { h: string; p: string[] };
type PrivacyContent = { updated: string; intro: string; sections: Section[] };

// Placeholder notice per locale (replaced wholesale by the final text).
const PENDING: Record<Locale, string> = {
  zh: "本页正文正在定稿，即将更新。如对个人信息处理有任何疑问，请通过 lunan@jdradiator.com 联系我们。",
  en: "The full text of this policy is being finalised and will be published shortly. For any question about how we handle your information, contact lunan@jdradiator.com.",
  ru: "Полный текст политики готовится и скоро будет опубликован. По вопросам обработки ваших данных пишите на lunan@jdradiator.com.",
  es: "El texto completo de esta política se está ultimando y se publicará en breve. Para cualquier consulta sobre el tratamiento de sus datos, escriba a lunan@jdradiator.com.",
  mn: "Энэхүү бодлогын бүрэн эх бэлтгэгдэж байгаа бөгөөд удахгүй нийтлэгдэнэ. Мэдээллийн боловсруулалтын талаар асуух зүйл байвал lunan@jdradiator.com хаягаар холбогдоно уу.",
};

const CONTENT: Record<Locale, PrivacyContent> = {
  zh: { updated: "", intro: PENDING.zh, sections: [] },
  en: { updated: "", intro: PENDING.en, sections: [] },
  ru: { updated: "", intro: PENDING.ru, sections: [] },
  es: { updated: "", intro: PENDING.es, sections: [] },
  mn: { updated: "", intro: PENDING.mn, sections: [] },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isValidLocale(lang) ? lang : "en";
  const title = `${privacyText(locale).label} — Jiuding`;
  return {
    title,
    alternates: {
      canonical: `${BASE_URL}/${locale}/privacy`,
      languages: languageAlternates("/privacy"),
    },
    robots: PLACEHOLDER ? { index: false, follow: true } : undefined,
    openGraph: { title, url: `${BASE_URL}/${locale}/privacy` },
  };
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isValidLocale(lang) ? lang : "en";
  const t = CONTENT[locale];

  return (
    <div>
      <section className="py-20 lg:py-24 px-6 lg:px-14 bg-gray-50">
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight max-w-3xl text-balance">
          {privacyText(locale).label}
        </h1>
        {t.updated && <p className="text-sm text-gray-500 mt-5">{t.updated}</p>}
      </section>

      <section className="py-16 lg:py-20 px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto space-y-12">
          <p className="text-lg text-gray-600 leading-relaxed">{t.intro}</p>
          {t.sections.map((s) => (
            <article key={s.h}>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">{s.h}</h2>
              {s.p.map((para, i) => (
                <p key={i} className="text-lg text-gray-600 leading-relaxed mb-4">{para}</p>
              ))}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
