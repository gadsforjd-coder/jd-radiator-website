import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import { getDocumentsByType, panelCatalogHref, formatDocTitle, type SiteDocument } from "@/lib/documents";
import type { Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const d = await getDictionary(lang as Locale);
  return {
    title: d.documents.metaTitle,
    description: d.documents.metaDescription,
    alternates: {
      canonical: `${BASE_URL}/${lang}/documents`,
      languages: languageAlternates("/documents"),
    },
    openGraph: pageOpenGraph({ lang, title: d.documents.metaTitle, description: d.documents.metaDescription, url: `${BASE_URL}/${lang}/documents` }),
  };
}

export default async function DocumentsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  const docStrings = d.documents as Record<string, string>;
  const docTitle = (doc: SiteDocument) =>
    doc.titleKey
      ? docStrings[doc.titleKey]
      : doc.type === "catalog"
        ? d.documents.catalogTitle
        : formatDocTitle(doc.type === "passport" ? d.documents.passportTitle : d.documents.manualTitle, doc.model);

  // The panel-radiator catalog links to the edition matching the current locale;
  // the full product catalog is a single edition shown as-is.
  const catalogDocs = getDocumentsByType("catalog").map((doc) =>
    doc.id === "panel-catalog" ? { ...doc, href: panelCatalogHref(locale) } : doc,
  );

  const sections: { heading: string; docs: SiteDocument[] }[] = [
    { heading: d.documents.sectionCatalog, docs: catalogDocs },
  ];

  return (
    <div className="py-24 px-6 lg:px-14">
      <div className="max-w-4xl mb-14">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">{d.documents.kicker}</p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight text-balance">{d.documents.title}</h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 text-pretty">{d.documents.intro}</p>
      </div>

      <div className="space-y-14">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-2xl font-bold mb-6 border-b pb-3">{section.heading}</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {section.docs.map((doc) => (
                <a
                  key={doc.id}
                  href={doc.href}
                  target="_blank"
                  rel="noopener"
                  className="group border border-gray-200 p-6 flex items-start gap-4 hover:border-[var(--jd-orange)] transition-colors"
                >
                  <span className="shrink-0 w-12 h-12 bg-[var(--jd-red)]/10 text-[var(--jd-red)] rounded flex items-center justify-center font-extrabold text-sm">{d.documents.pdfLabel}</span>
                  <span className="font-bold leading-snug group-hover:text-[var(--jd-red)] transition-colors">{docTitle(doc)}</span>
                </a>
              ))}
            </div>
          </section>
        ))}

        {/* Certificates / test reports are provided on request only (owner 2026-12-16). */}
        <section className="border border-gray-200 bg-gray-50 p-8">
          <h2 className="text-2xl font-bold mb-3">{d.documents.certsOnRequestTitle}</h2>
          <p className="text-gray-600 leading-relaxed mb-6 max-w-3xl">{d.documents.certsOnRequestText}</p>
          <a
            href={`/${locale}/contact`}
            data-umami-event="contact_click"
            data-umami-event-src="documents_certs_request"
            className="inline-block bg-[var(--jd-red)] text-white font-semibold px-6 py-3 hover:opacity-90 transition-opacity"
          >
            {d.documents.certsOnRequestCta} →
          </a>
        </section>
      </div>
    </div>
  );
}
