// ============================================================================
// Steel Panel Radiator Buying & Installation Guide (FAQ / knowledge base).
// GEO-optimized: question-shaped <h2> headers for clean AI extraction, plus
// FAQPage JSON-LD. Body is localized per locale from content/faq-guide/<lang>.json
// (falls back to en.json); per-locale canonical + hreflang point to the
// localized URLs so search engines index them cleanly.
//
// COMPLIANCE (LOCKED voice): family-run manufacturer since 2002; steel panel +
// steel column/designer radiators. Markets: Europe, Russia, Central Asia.
// Certifications stated as held/compliant only (CE, EN 442, ISO 9001 and
// ISO 14001). GOST: per the 2026-12-16 ruling (supersedes 2026-12-07), the site
// states that Jiuding holds GOST certification and its radiators meet
// GOST 31311-2022 — never publish the GOST certificate number or its dates.
// No certificate or test-report numbers, capacity, export/container counts, country counts,
// market share, patent numbers, or SGS specifics.
// ============================================================================

import type { Metadata } from "next";
import { BASE_URL } from "@/lib/constants";
import { loadFaqGuide, type FaqGuideContent } from "@/lib/page-content";
import { languageAlternates } from "@/lib/i18n";
import { CopyEmailButton } from "../ContactContext";
import { serializeJsonLd } from "@/lib/json-ld";
import { pageOpenGraph } from "@/lib/og";

const PAGE_TITLE = "Steel Panel Radiator Buying & Installation Guide (FAQ)";
const PAGE_DESC =
  "A practical FAQ on steel panel radiators: how to choose one, Type 11/21/22/33 differences, sizing and heat output, installation basics, what EN 442 means, and maintenance. From Jiuding Radiator, a family-run manufacturer since 2002.";

// Localized <title>/<meta description> (珊 approved 12-09; copy V1 2026-12-08).
const LOCALIZED_META: Record<string, { title: string; desc: string }> = {
  zh: {
    title: "钢制板式散热器选购与安装指南（常见问题）",
    desc: "钢制板式散热器实用问答：怎么选型、11/21/22/33型有什么区别、尺寸与散热量怎么估算、安装要点、EN 442标准是什么意思、日常怎么维护。来自九鼎散热器，2002年起的家族企业。",
  },
  ru: {
    title: "Стальные панельные радиаторы: как выбрать и установить (FAQ)",
    desc: "Практические ответы о стальных панельных радиаторах: как выбрать, чем отличаются типы 11/21/22/33, подбор по размеру и теплоотдаче, основы монтажа, что означает стандарт EN 442, уход. Jiuding Radiator — семейное производство с 2002 года.",
  },
  mn: {
    title: "Ган хавтгай радиатор сонгох, суурилуулах гарын авлага (FAQ)",
    desc: "Ган хавтгай радиаторын талаарх практик асуулт хариулт: хэрхэн сонгох, 11/21/22/33 төрлийн ялгаа, хэмжээ ба дулааны гарцыг тооцох, суурилуулалтын үндэс, EN 442 стандарт гэж юу вэ, арчилгаа. Jiuding Radiator — 2002 оноос хойш үйл ажиллагаа явуулж буй гэр бүлийн үйлдвэр.",
  },
  es: {
    title: "Radiadores de panel de acero: guía de compra e instalación (FAQ)",
    desc: "Preguntas frecuentes prácticas sobre radiadores de panel de acero: cómo elegir, diferencias entre los tipos 11/21/22/33, dimensionado y potencia térmica, nociones de instalación, qué significa la norma EN 442 y mantenimiento. Jiuding Radiator, fabricante familiar desde 2002.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const loc = LOCALIZED_META[lang];
  const title = loc?.title ?? PAGE_TITLE;
  const description = loc?.desc ?? PAGE_DESC;
  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/faq-guide`,
      languages: languageAlternates("/faq-guide"),
    },
    openGraph: pageOpenGraph({
      lang,
      title,
      description: loc
        ? loc.desc
        :
        "How to choose a steel panel radiator, Type 11/21/22/33 differences, sizing, installation, EN 442, and maintenance — answered.",
      url: `${BASE_URL}/${lang}/faq-guide`,
    }),
  };
}

function FaqGuideJsonLd({ faqs, lang }: { faqs: FaqGuideContent["faqs"]; lang: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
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
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
    />
  );
}

export default async function FaqGuidePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const c = await loadFaqGuide(lang);
  return (
    <div>
      <FaqGuideJsonLd faqs={c.faqs} lang={lang} />

      {/* Hero */}
      <section className="py-24 px-6 lg:px-14 bg-gray-50">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">
          {c.kicker}
        </p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight max-w-3xl text-balance">
          {c.h1}
        </h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 max-w-3xl text-pretty">
          {c.lead}
        </p>
      </section>

      {/* Question-shaped H2 sections for clean AI extraction */}
      <section className="py-20 px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto space-y-14">
          {c.faqs.map((item, i) => (
            <article key={i}>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">
                {item.q}
              </h2>
              <p className="text-lg text-gray-600 leading-relaxed">{item.a}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-6 lg:px-14 bg-gray-50 text-center">
        <h2 className="text-2xl font-bold mb-4">{c.ctaTitle}</h2>
        <p className="text-gray-600 mb-2">
          {c.ctaTalk} +86-22-69189950 · lunan@jdradiator.com
          <CopyEmailButton email="lunan@jdradiator.com" src="faq_guide" variant="inline" />
          {" / "}kevin@jdradiator.com
          <CopyEmailButton email="kevin@jdradiator.com" src="faq_guide" variant="inline" />
        </p>
        <p className="text-gray-500">https://www.jdradiator.com</p>
      </section>
    </div>
  );
}
