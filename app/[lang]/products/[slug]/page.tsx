import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import { products, productDescriptions, getProductBySlug, getProductImages, getProductDescription, categoryLabels, getLocalizedSubtitle, approxCenterDistance, testPressureFrom, localizeSpecValue, heatedAreaFrom, heatOutputAtDt30, heightsWithNote, PANEL_WALL_THICKNESS } from "@/lib/products";
import { getPanelSizes, panelDepth } from "@/lib/panelSizes";
import { getDocumentsForProduct, formatDocTitle, type SiteDocument } from "@/lib/documents";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { BASE_URL, SITE_NAME } from "@/lib/constants";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import ProductGallery from "./ProductGallery";
import ProductSizer from "./ProductSizer";
import QuickInquiry from "./QuickInquiry";
import { generatedDescription, getProductExtras } from "@/lib/productCopy";
import { getBuyerPage } from "@/lib/productBuyerPages";
import BuyerProductPage from "./BuyerProductPage";

export function generateStaticParams() {
  const params: { lang: string; slug: string }[] = [];
  for (const lang of locales) {
    for (const p of products) {
      params.push({ lang, slug: p.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return {};
  const labels = categoryLabels[lang] || categoryLabels.en;
  const categoryName = labels[product.category] || product.category;
  const localizedSubtitle = getLocalizedSubtitle(slug, lang);
  const title = `${product.model} ${localizedSubtitle} — ${categoryName}`;
  const description = product.factoryData
    ? `${product.model} ${localizedSubtitle}. Heat output ${product.specs.heatRange} (ΔT=50°C, factory data), heights ${heightsWithNote(slug, product.specs.heights, "en")}. New ${categoryName.toLowerCase()} by ${SITE_NAME}. Custom colors and OEM available.`
    : `${product.model} ${localizedSubtitle}. Heat output ${product.specs.heatRange}, heights ${heightsWithNote(slug, product.specs.heights, "en")}. CE/EN442-certified ${categoryName.toLowerCase()} by ${SITE_NAME}. Custom colors and OEM available.`;
  const images = getProductImages(slug);

  // Buyer-question pages (lib/productBuyerPages.ts): buyer-wording title/description.
  const bp = getBuyerPage(slug, lang);
  if (bp) {
    return {
      title: { absolute: bp.metaTitle },
      description: bp.metaDescription,
      alternates: {
        canonical: `${BASE_URL}/${lang}/products/${slug}`,
        languages: languageAlternates(`/products/${slug}`),
      },
      openGraph: {
        title: bp.metaTitle,
        description: bp.metaDescription,
        url: `${BASE_URL}/${lang}/products/${slug}`,
        images: images.length > 0 ? [{ url: `${BASE_URL}${images[0]}`, alt: `${product.model} ${categoryName}` }] : undefined,
      },
    };
  }

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/products/${slug}`,
      languages: languageAlternates(`/products/${slug}`),
    },
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/${lang}/products/${slug}`,
      images: images.length > 0 ? [{ url: `${BASE_URL}${images[0]}`, alt: `${product.model} ${categoryName}` }] : undefined,
    },
  };
}

function ProductJsonLd({ product, lang }: { product: NonNullable<ReturnType<typeof getProductBySlug>>; lang: string }) {
  const labels = categoryLabels[lang] || categoryLabels.en;
  const images = getProductImages(product.slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.model} ${getLocalizedSubtitle(product.slug, lang)}`,
    description: `${labels[product.category]} by ${SITE_NAME}. Heat output ${product.specs.heatRange}, pressure rating ${product.specs.pressure}. Available in ${product.specs.colors}.`,
    brand: { "@type": "Brand", name: SITE_NAME },
    manufacturer: {
      "@type": "Organization",
      name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.",
    },
    image: images.length > 0 ? images.map((i) => `${BASE_URL}${i}`) : undefined,
    material: product.specs.material,
    url: `${BASE_URL}/${lang}/products/${product.slug}`,
    inLanguage: lang,
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

function BreadcrumbJsonLd({ lang, model, slug, homeName, productsName }: { lang: string; model: string; slug: string; homeName: string; productsName: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    inLanguage: lang,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: homeName, item: `${BASE_URL}/${lang}` },
      { "@type": "ListItem", position: 2, name: productsName, item: `${BASE_URL}/${lang}/products` },
      { "@type": "ListItem", position: 3, name: model, item: `${BASE_URL}/${lang}/products/${slug}` },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

// Renders "[text](/path)" markdown-style links inside generated copy.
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

// Labels for the factory-data spec rows of the 2026-12 new models (not in the
// shared dictionaries: only these pages use them).
const factoryLabels: Record<string, { factory: string; width: string; wall: string; connections: string; bottom: string; maxTemp: string }> = {
  en: { factory: "factory data", width: "Width", wall: "Wall thickness", connections: "Connections", bottom: "bottom inlet / outlet", maxTemp: "Max. water temperature" },
  ru: { factory: "данные завода", width: "Ширина", wall: "Толщина стенки", connections: "Подключение", bottom: "нижнее, подача / обратка", maxTemp: "Макс. температура теплоносителя" },
  mn: { factory: "үйлдвэрийн өгөгдөл", width: "Өргөн", wall: "Ханын зузаан", connections: "Холболт", bottom: "доод талаас, орох / гарах", maxTemp: "Усны дээд температур" },
  es: { factory: "datos de fábrica", width: "Ancho", wall: "Espesor de pared", connections: "Conexiones", bottom: "inferiores, ida / retorno", maxTemp: "Temperatura máx. del agua" },
  zh: { factory: "工厂数据", width: "宽度", wall: "壁厚", connections: "接口", bottom: "底部一进一出", maxTemp: "最高水温" },
};

export default async function ProductDetailPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const labels = categoryLabels[locale] || categoryLabels.en;
  const images = getProductImages(slug);
  // Native text first; for ru/mn/es models without a hand-written description,
  // a spec-built native paragraph instead of the English fallback (Yandex
  // flagged those pages as low-value: English body on a Russian page).
  // Some native descriptions keep the colour name in English; render it via the dictionary.
  const description = (
    productDescriptions[slug]?.[locale] ||
    generatedDescription(product, locale) ||
    getProductDescription(slug, locale)
  ).replaceAll("White RAL 9016", d.products.colorWhiteRal9016);
  const extras = getProductExtras(product, locale);

  // RU market expects technical parameters first: center distance,
  // working/test pressure and heat output near the top of the page.
  // New models with factory heat-output data: no EN442 label and no derived
  // figures (ΔT=30, 1.5× test pressure, H−60) — only factory spec-sheet values.
  const fd = product.factoryData;
  const fl = factoryLabels[locale] || factoryLabels.en;
  const heatLabel = fd ? `${d.products.heatOutput} (ΔT=50°C, ${fl.factory})` : d.products.heatOutput + " (EN442 ΔT=50°)";
  const centerDistance = fd ? fd.centerDistance ?? null : approxCenterDistance(product.specs.heights);
  const testPressure = fd ? fd.testPressure ?? null : testPressureFrom(product.specs.pressure);
  const keySpecRows = [
    centerDistance ? { label: d.products.centerDistance, value: centerDistance } : null,
    { label: d.products.pressure, value: product.specs.pressure },
    testPressure ? { label: d.products.testPressure, value: testPressure } : null,
    { label: heatLabel, value: product.specs.heatRange },
  ].filter((r): r is { label: string; value: string } => r !== null);

  // Low-temperature ΔT=30 output alongside ΔT=50 (EN 442 convention), all
  // locales; panel models use the tested n / DoP values. MN market (see Aqua Therm): heated area at
  // the local 150 W/m² design basis — the buyer's decision language.
  const heatOutputDt30 = !fd ? heatOutputAtDt30(product.specs.heatRange, slug) : null;
  const heatedArea = locale === "mn" ? heatedAreaFrom(product.specs.heatRange) : null;

  const productDocs = getDocumentsForProduct(slug);
  const docTitle = (doc: SiteDocument) =>
    doc.type === "catalog"
      ? d.documents.catalogTitle
      : doc.type === "passport"
        ? formatDocTitle(d.documents.passportTitle, doc.model)
        : doc.type === "manual"
          ? formatDocTitle(d.documents.manualTitle, doc.model)
          : formatDocTitle(doc.type === "en442" ? d.documents.en442Title : d.documents.cprTitle, doc.model);

  // Panel radiators have fixed per-size dimensions (factory data): surface the
  // depth in the main spec table and a full size table further down.
  const panelSizes = getPanelSizes(slug);
  const depthMm = panelDepth[slug];
  // RU/MN use Cyrillic unit symbols (matches localizeSpecValue convention).
  const u = locale === "ru" || locale === "mn"
    ? { mm: "мм", w: "Вт", kg: "кг", l: "л" }
    : { mm: "mm", w: "W", kg: "kg", l: "L" };
  // Chinese residential heating design index (采暖热指标, W/m²): heated area ≈ q / index.
  const HEAT_INDEX_CN = 60;

  const specRows = [
    { label: d.products.profile, value: product.specs.profile },
    { label: d.products.dimensions, value: heightsWithNote(slug, product.specs.heights, locale) },
    fd ? { label: fl.width, value: fd.widths } : null,
    depthMm ? { label: d.products.depth, value: `${depthMm} mm` } : fd ? { label: d.products.depth, value: fd.depth } : null,
    { label: heatLabel, value: product.specs.heatRange },
    heatOutputDt30 ? { label: d.products.heatOutput + " (EN442 ΔT=30°)", value: heatOutputDt30 } : null,
    heatedArea ? { label: d.products.heatedArea, value: heatedArea } : null,
    { label: d.products.pressure, value: product.specs.pressure },
    testPressure ? { label: d.products.testPressure, value: testPressure } : null,
    product.category === "panel" ? { label: d.products.wallThickness, value: PANEL_WALL_THICKNESS } : null,
    fd ? { label: fl.wall, value: fd.wallThickness } : null,
    fd ? { label: fl.connections, value: `${fd.connections} × G1/2"${fd.bottomConnection ? `, ${fl.bottom}` : ""}` } : null,
    fd ? { label: fl.maxTemp, value: fd.maxTemp } : null,
    { label: d.products.material, value: product.specs.material },
    { label: d.products.colors, value: product.specs.colors },
    { label: d.products.finish, value: product.specs.finish },
  ].filter((r): r is { label: string; value: string } => r !== null);

  const buyerPage = getBuyerPage(slug, locale);
  if (buyerPage) {
    return (
      <>
        <BreadcrumbJsonLd lang={locale} model={product.model} slug={product.slug} homeName={d.nav.home} productsName={d.nav.products} />
        <BuyerProductPage
          product={product}
          locale={locale}
          d={d}
          bp={buyerPage}
          panelSizes={panelSizes}
          productDocs={productDocs}
          docTitle={docTitle}
          categoryLabel={labels[product.category]}
        />
      </>
    );
  }

  return (
    <>
    <ProductJsonLd product={product} lang={locale} />
    <BreadcrumbJsonLd lang={locale} model={product.model} slug={product.slug} homeName={d.nav.home} productsName={d.nav.products} />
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
          <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-1">{labels[product.category]}</p>
          <h1 className="text-3xl lg:text-5xl font-bold tracking-tight mb-2">{product.model}</h1>
          <p className="text-gray-500 text-lg mb-8">{getLocalizedSubtitle(product.slug, locale)}</p>

          {/* RU market: technical parameters first — key spec table near the top */}
          {locale === "ru" && keySpecRows.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-bold mb-4 border-b pb-2">{d.products.keySpecs}</h2>
              <table className="w-full text-left">
                <tbody>
                  {keySpecRows.map((row) => (
                    <tr key={row.label} className="border-b border-gray-100">
                      <td className="py-3 pr-4 font-semibold text-gray-700 w-1/3">{row.label}</td>
                      <td className="py-3 text-gray-500">{localizeSpecValue(row.value, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Market-specific trust block (MN: market presence; ES: compliance/design/ESG; RU: durability) */}
          <div className={`border-l-4 border-[var(--jd-red)] bg-gray-50 px-5 py-4 rounded-r ${locale === "ru" ? "mb-8" : "mb-8 -mt-2"}`}>
            <p className="font-bold text-gray-900 mb-1">{d.products.marketTitle}</p>
            {/* Factory-data models hold no EN 442 report: drop the line claiming it. */}
            {!(fd && /EN ?442/.test(d.products.marketLine1)) && (
              <p className="text-sm text-gray-600 leading-relaxed">{d.products.marketLine1}</p>
            )}
            <p className="text-sm text-gray-600 leading-relaxed">{d.products.marketLine2}</p>
          </div>

          {/* First-screen one-step quick inquiry: minimal fields, submits in
              place (no page jump). The full attachment-capable form stays linked
              inside it and via the CTA below. */}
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

          {description && (
            <div className="mb-8">
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{description}</p>
            </div>
          )}

          <h2 className="text-xl font-bold mb-4 border-b pb-2">{d.products.specifications}</h2>
          <table className="w-full text-left">
            <tbody>
              {specRows.map((row) => (
                <tr key={row.label} className="border-b border-gray-100">
                  <td className="py-3 pr-4 font-semibold text-gray-700 w-1/3">{row.label}</td>
                  <td className="py-3 text-gray-500">{localizeSpecValue(row.value, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Full per-size spec table (panel radiators with factory data) */}
          {panelSizes.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold mb-4 border-b pb-2">{d.products.sizeTableTitle}</h2>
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
            </div>
          )}

          {/* Non-English locales: applications, wholesale/OEM note and related
              models — unique per-model body text plus internal links. */}
          {extras && (
            <div className="mt-8 space-y-8">
              <div>
                <h2 className="text-xl font-bold mb-4 border-b pb-2">{extras.applicationsTitle}</h2>
                <p className="text-gray-600 leading-relaxed"><InlineLinks text={extras.applications} /></p>
              </div>
              <div>
                <h2 className="text-xl font-bold mb-4 border-b pb-2">{extras.wholesaleTitle}</h2>
                <p className="text-gray-600 leading-relaxed"><InlineLinks text={extras.wholesale} /></p>
              </div>
              {extras.related.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold mb-4 border-b pb-2">{extras.relatedTitle}</h2>
                  <ul className="grid sm:grid-cols-2 gap-3">
                    {extras.related.map((r) => (
                      <li key={r.slug}>
                        <Link href={`/${locale}/products/${r.slug}`} className="block border border-gray-200 hover:border-[var(--jd-orange)] rounded px-4 py-3 transition-colors">
                          <span className="font-bold">{r.model}</span>
                          <span className="block text-xs text-gray-500 mt-0.5">{r.subtitle} · {r.heatRange}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Downloads: catalog + CE/EN442 + CPR documents matching this model */}
          {productDocs.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold mb-4 border-b pb-2">{d.documents.blockTitle}</h2>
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

          <div className="flex gap-4 mt-8 flex-wrap items-start">
            <Link href={`/${locale}/contact`} data-umami-event="contact_click" data-umami-event-src="product" className="inline-flex h-12 items-center px-6 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors">{d.products.inquiry}</Link>
            <ProductSizer
              slug={slug}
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
