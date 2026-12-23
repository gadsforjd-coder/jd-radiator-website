import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { serializeJsonLd } from "@/lib/json-ld";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = pageSeo("faq", lang);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/faq`,
      languages: languageAlternates("/faq"),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}/faq` }),
  };
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  const faqs = [
    // ru-only product scope + factory location (GPT check 12-23, Q08/Q10;
    // other locales do not define qScope/aScope)
    ...((d.faq as Record<string, string>).qScope
      ? [{ q: (d.faq as Record<string, string>).qScope, a: (d.faq as Record<string, string>).aScope }]
      : []),
    { q: d.faq.q1, a: d.faq.a1 },
    { q: d.faq.q2, a: d.faq.a2 },
    { q: d.faq.q3, a: d.faq.a3 },
    { q: d.faq.q4, a: d.faq.a4 },
    { q: d.faq.q5, a: d.faq.a5 },
    { q: d.faq.q6, a: d.faq.a6 },
    { q: d.faq.q7, a: d.faq.a7 },
    // zh-only current certification list (GEO W51, 2026-12-18; other locales
    // do not define qCerts/aCerts)
    ...((d.faq as Record<string, string>).qCerts
      ? [{ q: (d.faq as Record<string, string>).qCerts, a: (d.faq as Record<string, string>).aCerts }]
      : []),
    { q: d.faq.q8, a: d.faq.a8 },
    { q: d.faq.qUkca, a: d.faq.aUkca },
    { q: d.faq.q9, a: d.faq.a9 },
    { q: d.faq.q10, a: d.faq.a10 },
    { q: d.faq.q11, a: d.faq.a11 },
    { q: d.faq.q12, a: d.faq.a12 },
    { q: d.faq.q13, a: d.faq.a13 },
    { q: d.faq.q14, a: d.faq.a14 },
    { q: d.faq.q15, a: d.faq.a15 },
    { q: d.faq.q16, a: d.faq.a16 },
    { q: d.faq.q17, a: d.faq.a17 },
    { q: d.faq.q18, a: d.faq.a18 },
    { q: d.faq.q19, a: d.faq.a19 },
    // zh-only pricing Q&A (other locales do not define q20/a20)
    ...((d.faq as Record<string, string>).q20
      ? [{ q: (d.faq as Record<string, string>).q20, a: (d.faq as Record<string, string>).a20 }]
      : []),
    // MOQ & mixed-container orders (owner-approved V3, 2026-12-18). "moq" is
    // the anchor target for /<lang>/faq#moq links from product pages.
    { q: d.faq.qMoq, a: d.faq.aMoq, id: "moq" },
    { q: d.faq.qLcl, a: d.faq.aLcl },
    { q: d.faq.qLoad, a: d.faq.aLoad },
    { q: d.faq.qTerms, a: d.faq.aTerms },
  ] as { q: string; a: string; id?: string }[];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />

      {/* Hero */}
      <section className="jd-sec px-6 lg:px-14 bg-gray-50">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">{d.faq.kicker}</p>
        <h1 className="jd-title max-w-3xl text-balance">{d.faq.title}</h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 max-w-3xl text-pretty">{d.faq.intro}</p>
      </section>

      {/* FAQ Accordion */}
      <section className="jd-sec px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto">
          {faqs.map((item, i) => (
            <details key={i} id={item.id} className="group border-b border-gray-200 scroll-mt-24">
              <summary className="flex items-center justify-between cursor-pointer py-6 text-lg font-bold text-gray-900 hover:text-[var(--jd-red)] transition-colors list-none [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <span className="ml-4 text-2xl text-gray-400 group-open:rotate-45 transition-transform select-none">+</span>
              </summary>
              <div className="pb-6 pr-10">
                <p className="text-gray-600 text-lg leading-relaxed">{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
