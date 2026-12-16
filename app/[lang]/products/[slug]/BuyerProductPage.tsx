// Buyer-question layout for models with copy in lib/productBuyerPages.ts
// (currently JD-22K en/ru). H2s are phrased as buyer questions; adds
// FAQPage + enriched Product JSON-LD. Other product pages are untouched.
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/dictionary";
import type { Product } from "@/lib/products";
import { getProductImages, getLocalizedSubtitle } from "@/lib/products";
import type { PanelSize } from "@/lib/panelSizes";
import type { SiteDocument } from "@/lib/documents";
import { relatedProducts } from "@/lib/productCopy";
import { stripLinks, type BuyerPage } from "@/lib/productBuyerPages";
import { BASE_URL } from "@/lib/constants";
import ProductGallery from "./ProductGallery";
import ProductSizer from "./ProductSizer";
import QuickInquiry from "./QuickInquiry";

function InlineLinks({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        return m ? (
          <Link key={i} href={m[2]} className="text-[var(--jd-red)] font-semibold hover:underline">{m[1]}</Link>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

const h2Class = "text-xl font-bold mb-4 border-b pb-2";

export default function BuyerProductPage({
  product,
  locale,
  d,
  bp,
  panelSizes,
  productDocs,
  docTitle,
  categoryLabel,
}: {
  product: Product;
  locale: Locale;
  d: Dictionary;
  bp: BuyerPage;
  panelSizes: PanelSize[];
  productDocs: SiteDocument[];
  docTitle: (doc: SiteDocument) => string;
  categoryLabel: string;
}) {
  const images = getProductImages(product.slug);
  const url = `${BASE_URL}/${locale}/products/${product.slug}`;
  const u = locale === "ru" ? { mm: "мм", w: "Вт", kg: "кг", l: "л" } : { mm: "mm", w: "W", kg: "kg", l: "L" };
  const HEAT_INDEX_CN = 60;
  const related = relatedProducts(product);

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.model} — ${bp.h1}`,
    description: bp.schemaDescription,
    sku: product.model,
    mpn: product.model,
    category: categoryLabel,
    brand: { "@type": "Brand", name: "JIUDING" },
    manufacturer: { "@type": "Organization", name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.", url: BASE_URL },
    image: images.length > 0 ? images.map((i) => `${BASE_URL}${i}`) : undefined,
    material: product.specs.material,
    color: product.specs.colors,
    additionalProperty: bp.schemaProperties.map((p) => ({ "@type": "PropertyValue", name: p.name, value: p.value })),
    url,
    inLanguage: locale,
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: bp.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: stripLinks(f.a) },
    })),
  };

  return (
    <>
      <JsonLd data={productLd} />
      <JsonLd data={faqLd} />
      <div className="py-24 px-6 lg:px-14">
        <Link href={`/${locale}/products`} className="text-[var(--jd-red)] font-bold text-sm hover:underline">{d.products.backToProducts}</Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-8 [&>*]:min-w-0">
          {images.length > 0 ? (
            <ProductGallery images={images} model={product.model} whiteBg={!!product.factoryData} />
          ) : (
            <div className="min-h-[400px] bg-gray-100 flex items-center justify-center rounded-lg">
              <span className="text-6xl font-black text-gray-200">{product.model}</span>
            </div>
          )}

          <div>
            <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-1">{categoryLabel}</p>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mb-2">{bp.h1}</h1>
            <p className="text-gray-500 text-lg mb-8">{bp.tagline}</p>

            {/* 1. What it is — direct answer first */}
            <section className="mb-8">
              <h2 className={h2Class}>{bp.whatItIs.h2}</h2>
              {bp.whatItIs.paragraphs.map((p, i) => (
                <p key={i} className="text-gray-600 leading-relaxed mb-3"><InlineLinks text={p} /></p>
              ))}
            </section>

            {/* First-screen quick inquiry (unchanged component) */}
            <div className="mb-8">
              <QuickInquiry
                locale={locale}
                model={product.model}
                t={d.contact.quickInquiry}
                countryDict={{
                  countrySearchPlaceholder: d.calculator.countrySearchPlaceholder,
                  countryOther: d.calculator.countryOther,
                }}
              />
            </div>

            {/* 2. Specification table */}
            <section>
              <h2 className={h2Class}>{bp.specs.h2}</h2>
              <table className="w-full text-left">
                <tbody>
                  {bp.specs.rows.map((row) => (
                    <tr key={row.label} className="border-b border-gray-100">
                      <td className="py-3 pr-4 font-semibold text-gray-700 w-1/3">{row.label}</td>
                      <td className="py-3 text-gray-500">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bp.specs.note && <p className="text-xs text-gray-400 mt-2">{bp.specs.note}</p>}
            </section>

            {/* 3. Sizes */}
            <section className="mt-8">
              <h2 className={h2Class}>{bp.sizes.h2}</h2>
              {bp.sizes.paragraphs.map((p, i) => (
                <p key={i} className="text-gray-600 leading-relaxed mb-3"><InlineLinks text={p} /></p>
              ))}
              {panelSizes.length > 0 && (
                <>
                  <div className="max-h-[420px] overflow-auto border border-gray-100 rounded">
                    <table className="w-full text-left text-sm">
                      <thead className="sticky top-0 bg-gray-50">
                        <tr>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.height} ({u.mm})</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.length} ({u.mm})</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.depth} ({u.mm})</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.heatOutput} ({u.w})</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.weight} ({u.kg})</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.waterContent} ({u.l})*</th>
                          <th className="py-2 px-3 font-semibold text-gray-700">{d.products.heatedAreaCn}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {panelSizes.map((s) => (
                          <tr key={`${s.h}x${s.l}`} className="border-t border-gray-100">
                            <td className="py-2 px-3 text-gray-600">{s.h}</td>
                            <td className="py-2 px-3 text-gray-600">{s.l}</td>
                            <td className="py-2 px-3 text-gray-600">{s.d}</td>
                            <td className="py-2 px-3 text-gray-600">{s.q}</td>
                            <td className="py-2 px-3 text-gray-600">{s.w ?? "—"}</td>
                            <td className="py-2 px-3 text-gray-600">{s.v ?? "—"}</td>
                            <td className="py-2 px-3 text-gray-600">≈ {Math.round(s.q / HEAT_INDEX_CN)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{d.products.waterContentNote}</p>
                  <p className="text-xs text-gray-400 mt-2">{d.products.sizeTableNote}</p>
                </>
              )}
            </section>

            {/* 4. Standards & certification */}
            <section className="mt-8">
              <h2 className={h2Class}>{bp.certification.h2}</h2>
              <ul className="grid sm:grid-cols-2 gap-3 mb-4">
                {bp.certification.items.map((c) => (
                  <li key={c.name} className="border border-gray-200 rounded px-4 py-3">
                    <span className="font-bold block">{c.name}</span>
                    <span className="text-sm text-gray-500">{c.text}</span>
                  </li>
                ))}
              </ul>
              {bp.certification.paragraphs.map((p, i) => (
                <p key={i} className="text-gray-600 leading-relaxed"><InlineLinks text={p} /></p>
              ))}
            </section>

            {/* 5. MOQ & container loading */}
            <section className="mt-8">
              <h2 className={h2Class}>{bp.moq.h2}</h2>
              {bp.moq.paragraphs.map((p, i) => (
                <p key={i} className="text-gray-600 leading-relaxed mb-3"><InlineLinks text={p} /></p>
              ))}
            </section>

            {/* 6. FAQ */}
            <section className="mt-8">
              <h2 className={h2Class}>{bp.faqTitle}</h2>
              <div className="space-y-5">
                {bp.faq.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-bold text-gray-900 mb-1">{f.q}</h3>
                    <p className="text-gray-600 leading-relaxed"><InlineLinks text={f.a} /></p>
                  </div>
                ))}
              </div>
            </section>

            {/* Downloads (passport etc.) */}
            {productDocs.length > 0 && (
              <div className="mt-8">
                <h2 className={h2Class}>{d.documents.blockTitle}</h2>
                <ul className="space-y-3">
                  {productDocs.map((doc) => (
                    <li key={doc.id}>
                      <a href={doc.href} target="_blank" rel="noopener" className="group flex items-center gap-3 text-gray-700 hover:text-[var(--jd-red)] transition-colors">
                        <span className="shrink-0 w-10 h-10 bg-[var(--jd-red)]/10 text-[var(--jd-red)] rounded flex items-center justify-center font-extrabold text-xs">{d.documents.pdfLabel}</span>
                        <span className="font-semibold group-hover:underline">{docTitle(doc)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {related.length > 0 && (
              <div className="mt-8">
                <h2 className={h2Class}>{bp.relatedTitle}</h2>
                <ul className="grid sm:grid-cols-2 gap-3">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link href={`/${locale}/products/${r.slug}`} className="block border border-gray-200 hover:border-[var(--jd-orange)] rounded px-4 py-3 transition-colors">
                        <span className="font-bold">{r.model}</span>
                        <span className="block text-xs text-gray-500 mt-0.5">{getLocalizedSubtitle(r.slug, locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-4 mt-8 flex-wrap items-start">
              <Link href={`/${locale}/contact`} data-umami-event="contact_click" data-umami-event-src="product" className="inline-flex h-12 items-center px-6 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors">{d.products.inquiry}</Link>
              <ProductSizer
                slug={product.slug}
                category={product.category}
                heatRange={product.specs.heatRange}
                heights={product.specs.heights}
                panelSizes={panelSizes}
                locale={locale}
                dict={d}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
