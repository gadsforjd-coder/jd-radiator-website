// ============================================================================
// 隐私政策 (Privacy Policy) — all 5 locales. Owner 珊 approved G2 (2026-12-16).
// Body text: 店小二's final copy v1.0 (珊 reviewed), stored in content/privacy/*.md
// and compiled to lib/privacy-content.ts by scripts/build-privacy-content.py.
// To change the text: edit the .md, rerun the script, update the date line in
// all five files together.
// ============================================================================

import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import { isValidLocale, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { PRIVACY } from "@/lib/privacy-content";
import { pageOpenGraph } from "@/lib/og";

// Render bare e-mail addresses as mailto links.
function withMail(text: string) {
  const parts = text.split(/([\w.+-]+@[\w-]+\.[\w.]+[a-z])/i);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={`mailto:${part}`} className="text-[var(--jd-red)] underline underline-offset-2">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isValidLocale(lang) ? lang : "en";
  const title = `${PRIVACY[locale].title} — Jiuding`;
  return {
    title,
    alternates: {
      canonical: `${BASE_URL}/${locale}/privacy`,
      languages: languageAlternates("/privacy"),
    },
    openGraph: pageOpenGraph({ lang: locale, title, url: `${BASE_URL}/${locale}/privacy` }),
  };
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isValidLocale(lang) ? lang : "en";
  const t = PRIVACY[locale];
  const body = "text-lg text-gray-600 leading-relaxed";

  return (
    <div>
      <section className="py-20 lg:py-24 px-6 lg:px-14 bg-gray-50">
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight max-w-3xl text-balance">{t.title}</h1>
        <p className="text-sm text-gray-500 mt-5">{t.updated}</p>
      </section>

      <section className="py-16 lg:py-20 px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto space-y-12">
          {t.sections.map((s) => (
            <article key={s.h}>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4">{s.h}</h2>
              {s.blocks.map((b, i) =>
                b.type === "p" ? (
                  <p key={i} className={`${body} mb-4`}>{withMail(b.text)}</p>
                ) : b.type === "ol" ? (
                  <ol key={i} className={`${body} list-decimal pl-6 space-y-2 mb-4`}>
                    {b.items.map((it, j) => <li key={j}>{withMail(it)}</li>)}
                  </ol>
                ) : (
                  <ul key={i} className={`${body} list-disc pl-6 space-y-2 mb-4`}>
                    {b.items.map((it, j) => <li key={j}>{withMail(it)}</li>)}
                  </ul>
                ),
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
