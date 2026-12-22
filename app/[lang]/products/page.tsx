import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { getDictionary } from "@/lib/dictionary";
import { coverWidthFactor } from "@/lib/imageSizing";
import { scaleSize } from "@/lib/imagePosition";
import { products, categoryLabels, productImages, imageObjectPosition, getLocalizedSubtitle, localizeSpecValue } from "@/lib/products";
import { getPostBySlug } from "@/lib/blog";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import Link from "next/link";
import Image from "next/image";
import QuickInquiry from "./[slug]/QuickInquiry";
import SalesWaLink from "../SalesWaLink";
import ColumnHeaders from "./ColumnHeaders";
import { listingIntro, categoryLead, categoryCardDesc, modelsCount } from "@/lib/productsListingCopy";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = pageSeo("products", lang);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/products`,
      languages: languageAlternates("/products"),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}/products` }),
  };
}

// List card = 3:4 object-cover frame. Card widths follow the grid: 2 cols
// with px-6 + gap-4 below md, 3 cols (md), 4 cols with lg:px-14 (lg+). Wide
// photos are cover-scaled to the card HEIGHT, so the rendered width is the
// card width × coverWidthFactor — `sizes` must say so or the browser fetches
// a candidate too narrow to fill the card (image review #25).
function listCardSizes(src: string): string {
  const f = coverWidthFactor(src, 3 / 4);
  return [
    `(max-width: 767px) ${scaleSize("calc(50vw - 32px)", f)}`,
    `(max-width: 1023px) ${scaleSize("calc(33.3vw - 27px)", f)}`,
    scaleSize("calc(25vw - 40px)", f),
  ].join(", ");
}

// Category-card images (top of the listing). Bimetal uses a real JD80/80
// product photo — the old AI category image showed a cast-iron-style column,
// not the copper-tube/aluminium-fin product.
const categoryCardImages: Record<"designer" | "column" | "towel" | "bimetal" | "panel", string> = {
  designer: "/assets/ai-images/cat-designer.jpg",
  column: "/assets/products/jdgz3/hero.jpg",
  towel: "/assets/products/jdwy-s/scene-1.jpg",
  bimetal: "/assets/products/jd80-80/hero.jpg",
  panel: "/assets/ai-images/cat-panel.jpg",
};

export default async function ProductsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);
  const labels = categoryLabels[locale] || categoryLabels.en;
  const categories = ["designer", "column", "towel", "bimetal", "panel"] as const;
  // Localized "related guide" link — points each locale at its own cold-bottom
  // guide (post exists in all 5 locales). Anchor = the post's localized title,
  // feeding internal-link equity to the guide from a high-authority page.
  const coldBottomGuide = getPostBySlug("radiator-cold-at-bottom");
  const coldBottomTitle = coldBottomGuide?.content[locale]?.title ?? coldBottomGuide?.content.en?.title;
  // Wholesale-buyer guides (GEO W51, 2026-12-18): the Type 22 wholesale article
  // and the "verify a Tianjin factory" article answer the buyer questions paid
  // and AI-referred visitors arrive with. Both exist in all 5 locales; anchor =
  // the post's localized title. Rendered next to the cold-bottom guide link.
  const buyerGuides = [
    "type-22-panel-radiators-china-wholesale-reliable-manufacturer",
    "tianjin-steel-panel-radiator-manufacturer-how-to-verify",
    "steel-tubular-radiators-towel-rails-uzbekistan",
  ].flatMap((slug) => {
    const post = getPostBySlug(slug);
    const title = post?.content[locale]?.title;
    return title ? [{ slug, title }] : [];
  });

  // Certification badge strip (运营 copy B1 — landing-copy-fixes_2026-11-06_V1).
  // The products listing is the primary paid-traffic landing page yet carried no
  // compliance signal; this surfaces trust above the category grid. Badge set
  // matches the homepage CertMarquee (includes ISO 14001). Authored locales only
  // (en/ru/mn); ru/mn use the Cyrillic ГОСТ per the operations copy.
  const certStrips: Partial<Record<Locale, { label: string; badges: string[] }>> = {
    en: { label: "Certified:", badges: ["CE (EN 442)", "GOST", "ISO 9001", "ISO 14001", "UKCA", "SGS", "Sedex"] },
    ru: { label: "Сертификаты:", badges: ["CE (EN 442)", "ГОСТ", "ISO 9001", "ISO 14001", "UKCA", "SGS", "Sedex"] },
    mn: { label: "Гэрчилгээ:", badges: ["CE (EN 442)", "ГОСТ", "ISO 9001", "ISO 14001", "UKCA", "SGS", "Sedex"] },
  };
  const certStrip = certStrips[locale];

  return (
    <div>
      <div className="relative h-[240px] lg:h-[400px] overflow-hidden bg-[#1C1310]">
        <Image src="/assets/ai-images/stock-panel-radiator.jpg" alt="" aria-hidden="true" fill className="object-cover opacity-40" sizes="100vw" priority />
        <div className="absolute inset-0 flex items-end px-6 lg:px-14 pb-8 lg:pb-12">
          <div className="max-w-4xl w-full">
            <p className="text-[var(--jd-red)] uppercase mb-4 jd-kicker">{d.products.kicker}</p>
            <h1 className="text-white mb-6 jd-title">{d.products.title}</h1>
            {/* Above-the-fold inquiry CTA — visible immediately on cold mobile.
                Reuses existing contact dict strings so no new translation keys.
                WhatsApp rotates to the visitor's assigned salesperson (SalesWaLink).
                2026-12-07: the quote button now scrolls to the quick-inquiry form
                ON THIS PAGE (#quick-inquiry) instead of navigating away to
                /{locale}/contact. Paid traffic lands here (~100% of ad sessions
                hit /ru/products); sending them to another page lost the lead
                before the form was ever seen. The target section already carries
                id="quick-inquiry" + scroll-mt-24, so no new markup is needed. */}
            <div className="flex flex-wrap gap-3">
              <Link
                href="#quick-inquiry"
                data-umami-event="contact_click"
                data-umami-event-src="products_hero"
                className="inline-flex items-center gap-2 min-h-11 px-5 bg-[var(--jd-red)] text-white jd-action rounded hover:bg-orange-700 transition-colors shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
                {d.contact.email}
              </Link>
              <SalesWaLink
                src="products_hero"
                label="WhatsApp"
                className="inline-flex items-center gap-2 min-h-11 px-5 bg-[#25D366] hover:bg-[#1ebe5d] text-white jd-action rounded transition-colors shadow-[0_2px_12px_rgba(0,0,0,0.35)]"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </SalesWaLink>
            </div>
          </div>
        </div>
      </div>
      <div className="pt-8 pb-16 px-6 lg:px-14">

      {/* Category cards — first thing under the hero (owner 珊 2026-12-20).
          Same visual language as the homepage product cards (orange ordinal,
          rounded border, hover glow); each jumps to its section anchor below.
          Image height steps down at 5 columns so the whole row (incl. the
          one-line desc) fits under the hero on a 1440×900 first screen; on
          mobile the 5th card spans both columns instead of leaving a hole. */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-14">
        {categories.map((cat, i) => (
          <Link
            key={cat}
            href={`#${cat}`}
            className="group relative flex flex-col overflow-hidden rounded-lg bg-white border border-[#F1E7DC] shadow-[0_4px_16px_rgba(30,41,59,0.05)] product-card-hover transition-all duration-500 max-md:last:col-span-2"
          >
            <div className="relative h-[170px] md:h-[230px] lg:h-[180px] xl:h-[190px] overflow-hidden bg-gradient-to-b from-[#FFF7ED] to-white">
              <Image src={categoryCardImages[cat]} alt={labels[cat]} fill className="object-cover transition-transform duration-700 group-hover:scale-105" sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 20vw" />
              <span className="absolute top-3 left-4 text-[var(--jd-red)]/80 jd-ordinal">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="p-4 lg:p-5 flex-1">
              <p className="mb-1 text-[#1E293B] group-hover:text-[var(--jd-red)] transition-colors jd-card max-md:text-[16px]!">{labels[cat]}</p>
              <p className="text-gray-400 mb-2 jd-small">{modelsCount(products.filter((p) => p.category === cat).length, locale)}</p>
              <p className="text-[#64748B] jd-small">{(categoryCardDesc[locale] ?? categoryCardDesc.en)[cat]}</p>
            </div>
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--jd-red)] scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
          </Link>
        ))}
      </div>

      {certStrip && (
        <div className="mb-14 rounded-xl border border-[#F1E7DC] bg-[#FFF7ED] px-5 py-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <span className="text-[var(--jd-red)] uppercase tracking-[0.18em] font-extrabold text-xs">{certStrip.label}</span>
            {certStrip.badges.map((b) => (
              <span key={b} className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#F1E7DC] text-[var(--jd-red)] font-black text-xs">{b}</span>
            ))}
          </div>
        </div>
      )}

      {categories.map((cat) => {
        const catProducts = products.filter((p) => p.category === cat);
        if (catProducts.length === 0) return null;
        return (
          <div key={cat} id={cat} className="mb-16 scroll-mt-28">
            <h2 className="jd-subhead mb-6 border-b-2 border-[var(--jd-red)] pb-3 inline-block">{labels[cat]} <span className="text-gray-400 text-base font-normal ml-2">{modelsCount(catProducts.length, locale)}</span></h2>
            {categoryLead[locale]?.[cat] && (
              <p className="text-gray-600 max-w-4xl mt-2 jd-body">{categoryLead[locale][cat].replaceAll("White RAL 9016", d.products.colorWhiteRal9016)}</p>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
              {catProducts.map((p) => {
                const images = productImages[p.slug];
                const heroSrc = images?.[0];
                return (
                  <Link key={p.slug} href={`/${locale}/products/${p.slug}`} className="border border-gray-200 hover:border-[var(--jd-orange)] transition-colors group rounded-lg overflow-hidden">
                    <div className="relative aspect-[3/4] bg-gray-50">
                      {heroSrc ? (
                        <Image src={heroSrc} alt={p.model} fill className="object-cover" style={{ objectPosition: imageObjectPosition[heroSrc] }} sizes={listCardSizes(heroSrc)} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-2xl font-black text-gray-300">{p.model}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="group-hover:text-[var(--jd-orange)] transition-colors jd-card">{p.model}</h3>
                      <p className="text-gray-500 mt-1 jd-small">{getLocalizedSubtitle(p.slug, locale)}</p>
                      <p className="text-[var(--jd-red)] mt-1 jd-small">{localizeSpecValue(p.specs.heatRange, locale)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
            {cat === "column" && <ColumnHeaders locale={locale} />}
          </div>
        );
      })}

      {/* Quick inquiry + buyer guides + intro — moved to the END of the listing
          (owner 珊 2026-12-20: show categories first). The hero 索取报价 CTA still
          jumps here via #quick-inquiry. Originally first-screen because the products LISTING page is where paid
          traffic actually lands (/ru/products accounts for ~100% of ad
          sessions), yet the lead form previously lived only on detail pages, so
          paid visitors never saw a form (inquiries stuck at 0). Generic model
          (no single product here); location="list" splits attribution from the
          detail-page form (Umami form_location=list + source=products_list_quick). */}
      <div id="quick-inquiry" className="scroll-mt-24 max-w-3xl mx-auto mt-4 mb-14">
        <QuickInquiry
          locale={locale}
          model="products-listing"
          t={d.contact.quickInquiry}
          countryDict={{
            countryLabel: d.contact.formCountry,
            countrySearchPlaceholder: d.calculator.countrySearchPlaceholder,
            countryOther: d.calculator.countryOther,
          }}
          location="list"
        />
      </div>

      {(coldBottomTitle || buyerGuides.length > 0) && (
        <ul className="flex flex-col gap-2.5 mb-10">
          {buyerGuides.map((g) => (
            <li key={g.slug}>
              <Link href={`/${locale}/blog/${g.slug}`} className="inline-flex items-center gap-2 text-sm text-[var(--jd-red)] font-semibold hover:underline">
                <span aria-hidden="true">📘</span>{g.title} →
              </Link>
            </li>
          ))}
          {coldBottomTitle && (
            <li>
              <Link href={`/${locale}/blog/radiator-cold-at-bottom`} className="inline-flex items-center gap-2 text-sm text-[var(--jd-red)] font-semibold hover:underline">
                <span aria-hidden="true">📘</span>{coldBottomTitle} →
              </Link>
            </li>
          )}
        </ul>
      )}

      {/* Native intro text (non-English locales): the listing was a bare model
          grid with no body copy — flagged by Yandex Webmaster as low-value. */}
      {listingIntro[locale] && (
        <p className="max-w-4xl text-gray-600 mb-10 jd-body">{listingIntro[locale]}</p>
      )}
      </div>
    </div>
  );
}
