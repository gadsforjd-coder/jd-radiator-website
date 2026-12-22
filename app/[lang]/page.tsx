import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { AQUAFLAME_EXPIRY_MS, BASE_URL } from "@/lib/constants";
import Link from "next/link";
import Image from "next/image";
import TechBreakdown from "./TechBreakdown";
import CertMarquee from "./CertMarquee";
import HeroCarousel, { type HeroSlide } from "./HeroCarousel";
import { VRTour } from "./VRTour";
import { vrTourUrl } from "@/lib/vr";
import CustomerMap from "./CustomerMap";
import QuickInquiry from "./products/[slug]/QuickInquiry";
import { OemSteps, WhyChooseList } from "./ExpandList";
import { pageOpenGraph } from "@/lib/og";
import { getPostBySlug } from "@/lib/blog";

// Small line icons paired with the homepage stat metrics.
const ICON = "w-5 h-5";
const STAT_ICONS = {
  experience: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={ICON}><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>
  ),
  markets: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={ICON}><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
  ),
  oem: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={ICON}><path d="m12 2 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5" /></svg>
  ),
  quality: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={ICON}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
  ),
};

const metaByLocale: Record<string, { title: string; description: string }> = {
  en: {
    title: "JIUDING Radiator | Steel Radiator Manufacturer & OEM Partner",
    description:
      "EN 442 compliant steel radiator manufacturer since 2002. Designer, column, panel radiators and heated towel rails. OEM/ODM for Europe, Russia and Central Asia. Get a quote today.",
  },
  zh: {
    // Baidu-summary copy finalized by owner 珊 (relayed 2026-12-03). Exact text —
    // do not edit without owner sign-off. No GOST/UKCA/cert numbers here.
    title: "九鼎散热器|钢制散热器制造商与OEM合作伙伴",
    description:
      "天津市九鼎阳光暖通有限公司(九鼎散热器)，2002年成立，专业制造钢制散热器：设计款、柱式、板式及毛巾架，产品符合 CE、EN 442，供货欧洲、俄罗斯、中亚，支持OEM/ODM，欢迎询价。",
  },
  ru: {
    title: "JIUDING Radiator | Производитель стальных радиаторов и OEM-партнёр",
    description:
      "Производитель стальных радиаторов с 2002 года, соответствие EN 442. Дизайнерские, колончатые, панельные радиаторы и полотенцесушители. OEM/ODM для Европы, России и Центральной Азии.",
  },
  mn: {
    title: "JIUDING Radiator | Ган радиатор үйлдвэрлэгч ба OEM түнш",
    description:
      "2002 оноос хойш EN 442-д нийцсэн ган радиатор үйлдвэрлэгч. Дизайнер, баганат, хавтгай радиатор, алчуур хатаагч. Европ, Орос, Төв Азид OEM/ODM.",
  },
  es: {
    title: "JIUDING Radiator | Fabricante de Radiadores de Acero y Socio OEM",
    description:
      "Fabricante de radiadores de acero conforme con EN 442 desde 2002. Radiadores de diseño, columna, panel y toalleros calefactados. OEM/ODM para Europa, Rusia y Asia Central.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = metaByLocale[lang] || metaByLocale.en;
  return {
    title: { absolute: meta.title },
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}`,
      languages: languageAlternates(""),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}` }),
  };
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  // Conversion-sprint hero CTAs: primary → same-page #quick-inquiry short form
  // (keeps paid visitors ON the homepage instead of sending them to /contact,
  // where they dropped off before submitting), secondary → products. Both tracked
  // under src=home_hero so umami can separate hero clicks from footer (wa_click) /
  // contact page. `anchor` makes it a plain in-page <a> that smooth-scrolls
  // (html{scroll-behavior:smooth}); the hero_quote_click event is kept so the
  // existing hero-exit measurement continues uninterrupted.
  const heroCta1: HeroSlide["cta1"] = {
    label: d.hero.cta1,
    href: `/${locale}/contact`,
    anchor: "#quick-inquiry",
    event: "hero_quote_click",
    eventSrc: "home_hero",
  };
  // Brand slide secondary → product overview (owner 12-22, after reviewing 16
  // competitor sites: "see products + one inquiry action" is the norm; WhatsApp
  // stays reachable via the site-wide floating ContactWidget).
  const heroCta2: NonNullable<HeroSlide["cta2"]> = {
    label: d.hero.ctaProducts,
    href: `/${locale}/products`,
    event: "hero_product_click",
    eventSrc: "home_hero",
  };

  // Hero carousel slides. The original static hero is always present; extra
  // product slides come from the optional `heroSlides` dictionary key — each is
  // only added when its translation exists, so locales without them gracefully
  // fall back.
  const slides: HeroSlide[] = [];

  // Original static hero (reproduces the pre-carousel hero exactly).
  slides.push({
    image: "/assets/ai-images/hero-banner.jpg",
    kicker: d.hero.kicker,
    title: d.hero.title,
    lead: d.hero.lead,
    // zh/en/mn only (owner 12-22: brand slide too little text); es/ru leads are full sentences.
    advantages: (d.hero as { advantages?: string[] }).advantages,
    // Brand slide primary → About (owner 12-22: "Talk to an Engineer" clashed with
    // the brand headline). RU keeps its price/availability inquiry button.
    cta1: locale === "ru" ? heroCta1 : {
      label: d.hero.ctaAbout,
      href: `/${locale}/about`,
      event: "hero_about_click",
      eventSrc: "home_hero_about",
    },
    cta2: heroCta2,
    focal: "left center", // product on the left — keep it from being cropped on narrow viewports
  });

  const steelColumn = d.heroSlides?.steelColumn;
  if (steelColumn) {
    slides.push({
      image: "/assets/ai-images/hero-steel-column.png",
      kicker: steelColumn.kicker,
      title: steelColumn.title,
      lead: steelColumn.lead,
      // Product slide → its own buttons (owner 12-22: same two buttons on every slide was repetitive).
      // cta2 still lands on the homepage quick-inquiry form so inquiry clicks are kept.
      cta1: { label: steelColumn.cta1, href: `/${locale}/products#column`, event: "hero_product_click", eventSrc: "home_hero_column" },
      cta2: { label: steelColumn.cta2, href: `/${locale}#quick-inquiry`, event: "hero_quote_click", eventSrc: "home_hero_column" },
      focal: "left center", // radiator on the left — keep it from being cropped on narrow viewports
    });
  }

  const panel = d.heroSlides?.panel;
  if (panel) {
    slides.push({
      image: "/assets/ai-images/hero-panel.png",
      kicker: panel.kicker,
      title: panel.title,
      lead: panel.lead,
      advantages: panel.advantages,
      // Product slide → its own buttons (owner 12-22: same two buttons on every slide was repetitive).
      // cta2 still lands on the homepage quick-inquiry form so inquiry clicks are kept.
      cta1: { label: panel.cta1, href: `/${locale}/products#panel`, event: "hero_product_click", eventSrc: "home_hero_panel" },
      cta2: { label: panel.cta2, href: `/${locale}#quick-inquiry`, event: "hero_quote_click", eventSrc: "home_hero_panel" },
      // Panel radiator spans ~4–37% of the photo width. A centred crop left only
      // a sliver on phones (image review #01) and touched its left end on
      // 1440×900; 8% keeps the body centred in the ~30%-wide mobile window and
      // clear of the left edge on desktop.
      focal: "8% center",
    });
  }

  // Aquaflame 2027 (Moscow, Crocus Expo, 1–4 Feb 2027) booth announcement —
  // all locales (owner 珊 2026-12-20). Code-rendered text only; NO contact
  // person/phone/email/WhatsApp on this slide (sales staff are at the booth).
  // Dropped automatically once a build/render happens after AQUAFLAME_EXPIRY_MS.
  const aquaflame = d.heroSlides?.aquaflame;
  if (aquaflame && Date.now() < AQUAFLAME_EXPIRY_MS) {
    slides.push({
      image: "/assets/ai-images/hero-aquaflame-2027.webp",
      kicker: aquaflame.kicker,
      title: aquaflame.title,
      lead: aquaflame.lead,
      advantages: aquaflame.advantages,
      cta1: {
        label: aquaflame.cta1,
        href: `/${locale}/contact`,
        event: "hero_expo_click",
        eventSrc: "home_hero_aquaflame",
      },
      cta2: {
        label: aquaflame.cta2,
        href: `/${locale}/products`,
        event: "hero_expo_products_click",
        eventSrc: "home_hero_aquaflame",
      },
      // Product render spans ~5–35% of the photo width; keep it in frame on
      // narrow viewports.
      focal: "6% center",
    });
  }

  // /ru wholesale-buyer guides (GEO W51, 2026-12-18): contextual links from the
  // Russian homepage to the two Russian articles that answer RU buyer queries
  // (Type 22 wholesale; how to verify a Tianjin factory). ru only — no other
  // locale's homepage has a guides block. Anchor = the post's ru title.
  const ruBuyerGuides =
    locale === "ru"
      ? [
          "type-22-panel-radiators-china-wholesale-reliable-manufacturer",
          "tianjin-steel-panel-radiator-manufacturer-how-to-verify",
        ].flatMap((slug) => {
          const title = getPostBySlug(slug)?.content.ru?.title;
          return title ? [{ slug, title }] : [];
        })
      : [];

  return (
    <>
      {/* Hero — rotating full-bleed carousel with warm scrim behind the text only */}
      {/* Full-bleed hero. NOTE: do NOT reintroduce `aspect-[..] max-h-screen`
          together — on wide/short viewports the aspect-ratio + capped height
          shrinks the section WIDTH (e.g. 1750px at 1920×1000), leaving a right
          whitespace band. Height is driven by min-height only so width always
          fills the viewport. Mobile uses svh so the section fits the always-
          visible area on iOS Safari (toolbar shown) and the bottom booth-number
          badge is never clipped under the browser chrome. */}
      <section id="hero" className="relative w-full min-h-[88svh] lg:min-h-screen scroll-mt-24 -mt-[96px] pt-[96px] flex items-center overflow-hidden bg-[#FFF7ED]">
        <HeroCarousel slides={slides} />

        {/* Stats strip at bottom — light bar, each metric paired with an icon */}
        <div className="absolute bottom-0 left-0 right-0 z-10 jd-strip">
          {/* zh-only first-screen company summary for Baidu snippet — exact copy
              from owner 珊 (2026-12-03); rendered before the stats block, zh only. */}
          {locale === "zh" && (
            <p className="border-t border-[#F1E7DC] bg-white/90 backdrop-blur-xl px-5 lg:px-9 py-3 text-[#64748B] jd-small">
              九鼎散热器由天津市九鼎阳光暖通有限公司生产，2002年成立，专业制造钢制散热器，供应欧洲、俄罗斯及中亚市场，支持OEM/ODM。
            </p>
          )}
          <div data-fab-avoid className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#F1E7DC] bg-white/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
            {[
              { num: d.stats.years, label: d.stats.yearsLabel, icon: STAT_ICONS.experience },
              { num: d.stats.markets, label: d.stats.marketsLabel, icon: STAT_ICONS.markets },
              { num: d.stats.oem, label: d.stats.oemLabel, icon: STAT_ICONS.oem },
              { num: d.stats.quality, label: d.stats.qualityLabel, icon: STAT_ICONS.quality },
            ].map((s, i) => (
              <div key={s.num} className="py-3.5 px-3 sm:px-5 lg:py-6 lg:px-9 border-r border-[#F1E7DC] last:border-r-0 flex items-center gap-2 sm:gap-2.5 lg:gap-3.5">
                <span className="shrink-0 w-9 h-9 lg:w-11 lg:h-11 rounded-xl bg-[var(--jd-red)]/10 text-[var(--jd-red)] flex items-center justify-center">{s.icon}</span>
                <div className="min-w-0">
                  {/* Type system v1.0 §4: one semantic size for every value. Only the
                      markets value (2nd cell) is grouped: each "segment /" is kept
                      together (no slash at a line start, no word split); the
                      original spaces between segments are re-emitted. */}
                  <strong className="block text-[var(--jd-red)] mb-1 jd-value">
                    {i === 1 ? s.num.split(/(?<=\/) /).map((part, j) => (
                      <span key={j}>{j > 0 && " "}<span className="jd-unit">{part}</span></span>
                    )) : s.num}
                  </strong>
                  <span className="block text-[#64748B] jd-small">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AquaTherm Almaty 2026 expo promotion fully removed 2026-09-20 (event past,
          approved by owner). Legacy paid-traffic links to /{lang}#aquatherm now
          simply land at the top of the page (the hero <section id="hero"> above). */}

      {/* Products — with numbering, hover glow, featured card */}
      <section className="bg-white text-[#1E293B] jd-sec px-6 lg:px-14">
        <div className="max-w-4xl jd-head">
          <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.products.kicker}</p>
          <h2 className="jd-section">{d.products.title}</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { title: d.products.designer, desc: d.products.designerDesc, href: `/${locale}/products#designer`, img: "/assets/ai-images/cat-designer.jpg", num: "01" },
            { title: d.products.steel, desc: d.products.steelDesc, href: `/${locale}/products#panel`, img: "/assets/ai-images/cat-panel.jpg", num: "02" },
            { title: d.products.towel, desc: d.products.towelDesc, href: `/${locale}/products#towel`, img: "/assets/products/jdwy-s/scene-1.jpg", num: "03" },
            { title: d.products.oem, desc: d.products.oemDesc, href: `/${locale}/contact`, img: "/assets/ai-images/cat-column.jpg", num: "04" },
          ].map((p) => (
            <Link
              key={p.num}
              href={p.href}
              className="group relative flex flex-col overflow-hidden rounded-lg bg-white border border-[#F1E7DC] shadow-[0_4px_16px_rgba(30,41,59,0.05)] product-card-hover transition-all duration-500"
            >
              <div className="relative h-[260px] overflow-hidden bg-gradient-to-b from-[#FFF7ED] to-white">
                <Image src={p.img} alt={p.title} fill className="object-cover transition-transform duration-700 group-hover:scale-105" sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw" />
                <span className="absolute top-4 left-5 text-[var(--jd-red)]/80 jd-ordinal">{p.num}</span>
              </div>
              <div className="p-6 flex-1">
                <h3 className="mb-2 text-[#1E293B] group-hover:text-[var(--jd-red)] transition-colors jd-card">{p.title}</h3>
                <p className="text-[#64748B] jd-body">{p.desc}</p>
              </div>
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--jd-red)] scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
            </Link>
          ))}
        </div>
        <div className="mt-12">
          <Link href={`/${locale}/products`} className="inline-flex min-h-14 items-center px-8 bg-[var(--jd-red)] text-white rounded-sm jd-action hover:bg-orange-700 transition-all hover:shadow-[0_0_30px_rgba(234,88,12,0.4)]">{d.products.viewAll}</Link>
        </div>
        <Link
          href={`/${locale}/calculator`}
          className="group mt-8 flex items-center justify-between gap-4 rounded-lg border border-[var(--jd-orange)]/40 bg-[#FFF7ED] px-6 py-5 hover:border-[var(--jd-orange)] hover:shadow-[0_0_24px_rgba(234,88,12,0.15)] transition-all"
        >
          <span className="inline-flex items-center gap-3 text-[#1E293B] jd-meta">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-[var(--jd-red)] shrink-0" aria-hidden="true">
              <rect x="5" y="3" width="14" height="18" rx="2" />
              <path d="M8 7h8" />
              <path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01" />
            </svg>
            {d.calculator.homeCta}
          </span>
          <span className="text-[var(--jd-red)] font-black text-xl shrink-0 group-hover:translate-x-1 transition-transform">→</span>
        </Link>
      </section>

      {/* Technology Breakdown — Nanfu-style interactive hotspot layout */}
      <TechBreakdown
        kicker={d.tech.kicker}
        title={d.tech.title}
        subtitle={d.tech.subtitle}
        cutawayAlt={d.tech.cutawayAlt}
        cutawayCaption={d.tech.cutawayCaption}
        features={[
          { title: d.tech.feature1, desc: d.tech.feature1Desc, num: "01" },
          { title: d.tech.feature2, desc: d.tech.feature2Desc, note: d.tech.feature2Note, num: "02" },
          { title: d.tech.feature3, desc: d.tech.feature3Desc, num: "03" },
          { title: d.tech.feature4, desc: d.tech.feature4Desc, num: "04" },
        ]}
      />

      {/* Applications — use cases */}
      <section className="bg-[#FFF7ED] text-[#1E293B] jd-sec px-6 lg:px-14">
        <div className="max-w-4xl jd-head">
          <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.applications.kicker}</p>
          <h2 className="jd-section">{d.applications.title}</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: d.applications.apartments, desc: d.applications.apartmentsDesc, img: "/assets/ai-images/scene-living-room.png" },
            { title: d.applications.hotels, desc: d.applications.hotelsDesc, img: "/assets/ai-images/scene-hotel-lobby.png" },
            { title: d.applications.villas, desc: d.applications.villasDesc, img: "/assets/ai-images/scene-designer-bedroom.png" },
            { title: d.applications.bathrooms, desc: d.applications.bathroomsDesc, img: "/assets/ai-images/scene-bathroom.png" },
            { title: d.applications.commercial, desc: d.applications.commercialDesc, img: "/assets/ai-images/scene-office.png" },
            { title: d.applications.construction, desc: d.applications.constructionDesc, img: "/assets/ai-images/scene-panel-kitchen.png" },
          ].map((a) => (
            <Link key={a.title} href={`/${locale}/cases`} className="group flex flex-col rounded-lg overflow-hidden bg-white border border-[#F1E7DC] shadow-[0_4px_16px_rgba(30,41,59,0.05)] hover:shadow-[0_10px_30px_rgba(234,88,12,0.14)] hover:border-[var(--jd-red)]/35 transition-all duration-300">
              <div className="relative h-[190px] overflow-hidden">
                <Image
                  src={a.img}
                  alt={a.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
                <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-white text-sm font-medium bg-[var(--jd-red)]/90 px-3 py-1 rounded-full">{d.applications.viewGallery} →</span>
                </div>
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-[#1E293B] mb-1.5 group-hover:text-[var(--jd-red)] transition-colors jd-card">{a.title}</h3>
                <p className="text-[#64748B] jd-body">{a.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Manufacturing — light section with white-framed factory photo cards */}
      <section className="bg-white text-[#1E293B] jd-sec px-6 lg:px-14 overflow-hidden">
        <div className="max-w-4xl jd-head">
          <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.manufacturing.kicker}</p>
          <h2 className="jd-section">{d.manufacturing.title}</h2>
        </div>
        {/* Each manufacturing step shown with its own photo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
          {[
            { label: d.manufacturing.welding, img: "/assets/ai-images/hero-manufacturing.jpg" },
            { label: d.manufacturing.surface, img: "/assets/ai-images/article-surface-treatment.jpg" },
            { label: d.manufacturing.inspection, img: "/assets/ai-images/about-quality-testing.jpg" },
            { label: d.manufacturing.packaging, img: "/assets/ai-images/about-factory-aerial.jpg" },
          ].map((m, i) => (
            <div key={i} className="group relative aspect-[4/5] rounded-xl overflow-hidden border border-[#F1E7DC] shadow-[0_4px_16px_rgba(30,41,59,0.06)] hover:shadow-[0_12px_30px_rgba(234,88,12,0.16)] transition-all duration-300">
              <Image
                src={m.img}
                alt={m.label}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220]/85 via-[#0B1220]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 lg:p-5">
                <b className="block text-white/60 mb-1 jd-index">0{i + 1}</b>
                {/* Long single words (mn "хэлбэржүүлэлт") must wrap inside the
                    half-width mobile card instead of being clipped. */}
                <span className="block text-white jd-card hyphens-auto [overflow-wrap:anywhere]">{m.label}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* VR Factory Tour — immersive 360° walkthrough */}
      <VRTour url={vrTourUrl(locale)} t={d.vr} />

      {/* OEM/ODM Support — Interactive process flow */}
      <section className="relative jd-sec-lg px-6 lg:px-14 bg-white overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[var(--jd-orange)]/5 rounded-full blur-[160px]" />
        <div className="relative z-10">
          <div className="text-center max-w-5xl mx-auto jd-head">
            <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.oemSupport.kicker}</p>
            {/* One line on desktop (lg:whitespace-nowrap); on mobile it wraps but
                text-balance evens the lines so no single word is orphaned. The
                md step keeps the longer translations (RU/MN) from overflowing
                before the nowrap kicks in at lg. */}
            <h2 className="text-[#1E293B] jd-section">{d.oemSupport.title}</h2>
          </div>
          {/* Horizontal process pipeline */}
          <div className="relative max-w-6xl mx-auto">
            {/* Animated connecting line */}
            <div className="hidden lg:block absolute top-[48px] left-[8%] right-[8%] h-[2px]">
              <div className="w-full h-full bg-gradient-to-r from-[var(--jd-red)]/20 via-[var(--jd-red)]/40 to-[var(--jd-red)]/20" />
              <div className="absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-[var(--jd-red)]/60 to-transparent animate-flow-line" />
            </div>
            <OemSteps
              items={[
                { title: d.oemSupport.customSize, desc: d.oemSupport.customSizeDesc, num: "01" },
                { title: d.oemSupport.customColor, desc: d.oemSupport.customColorDesc, num: "02" },
                { title: d.oemSupport.privateLabel, desc: d.oemSupport.privateLabelDesc, num: "03" },
                { title: d.oemSupport.customPackaging, desc: d.oemSupport.customPackagingDesc, num: "04" },
                { title: d.oemSupport.bulkProduction, desc: d.oemSupport.bulkProductionDesc, num: "05" },
                { title: d.oemSupport.projectSupply, desc: d.oemSupport.projectSupplyDesc, num: "06" },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Certifications — scrolling strip of real certificate scans (CE / CPR · EN 442) */}
      <section className="py-12 lg:py-16 bg-[#FFF7ED] border-y border-[#F1E7DC] overflow-hidden">
        <div className="text-center mb-8 px-6">
          <p className="uppercase mb-2 jd-kicker jd-light">{d.certs.kicker}</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {["CE", "EN 442", "ISO 9001", "ISO 14001", `13 bar ${d.certs.pressure}`].map((c) => (
              <span key={c} className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#F1E7DC] text-[var(--jd-red)] font-black text-xs">{c}</span>
            ))}
          </div>
        </div>
        <CertMarquee
          viewAllLabel={d.certs.kicker}
          viewAllHref={`/${locale}/credentials`}
          certs={[
            { img: "/assets/certs/img/cpr-certificate-jdwy-ch-22y-1.jpg", label: "CPR · EN 442 — JDWY-CH 22Y" },
            { img: "/assets/certs/img/cpr-certificate-jddh-d-5025-1.jpg", label: "CPR · EN 442 — JDDH-D 5025" },
            { img: "/assets/certs/img/cpr-certificate-jddh-s-5025-1.jpg", label: "CPR · EN 442 — JDDH-S 5025" },
            { img: "/assets/certs/img/cpr-certificate-jddh-d-7015-1.jpg", label: "CPR · EN 442 — JDDH-D 7015" },
            { img: "/assets/certs/img/cpr-certificate-jddh-s-7015-1.jpg", label: "CPR · EN 442 — JDDH-S 7015" },
            { img: "/assets/certs/img/cpr-certificate-jdwy-dhe-6015-1.jpg", label: "CPR · EN 442 — JDWY-DHE 6015" },
          ]}
        />
      </section>

      {/* Why Choose Jiuding — Bold numbered reasons */}
      <section className="relative jd-sec-lg px-6 lg:px-14 bg-white overflow-hidden">
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[400px] bg-[var(--jd-red)]/5 rounded-full blur-[160px]" />
        <div className="relative z-10 max-w-5xl mx-auto">
          <div className="text-center jd-head">
            <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.whyChoose.kicker}</p>
            <h2 className="text-[#1E293B] jd-section">{d.whyChoose.title}</h2>
          </div>
          <WhyChooseList
            items={[
              { title: d.whyChoose.experience, desc: d.whyChoose.experienceDesc },
              { title: d.whyChoose.export, desc: d.whyChoose.exportDesc },
              { title: d.whyChoose.quality, desc: d.whyChoose.qualityDesc },
              { title: d.whyChoose.customization, desc: d.whyChoose.customizationDesc },
              { title: d.whyChoose.service, desc: d.whyChoose.serviceDesc },
            ]}
          />
          {ruBuyerGuides.length > 0 && (
            <div className="mt-12">
              <p className="uppercase mb-4 jd-kicker jd-light">Оптовым покупателям</p>
              <div className="grid md:grid-cols-2 gap-4">
                {ruBuyerGuides.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/${locale}/blog/${g.slug}`}
                    className="group flex items-center justify-between gap-4 rounded-lg border border-[var(--jd-orange)]/40 bg-[#FFF7ED] px-6 py-5 hover:border-[var(--jd-orange)] hover:shadow-[0_0_24px_rgba(234,88,12,0.15)] transition-all"
                  >
                    <span className="text-[#1E293B] jd-meta">{g.title}</span>
                    <span className="text-[var(--jd-red)] font-black text-xl shrink-0 group-hover:translate-x-1 transition-transform">→</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Customer Map — global export presence */}
      <CustomerMap
        lang={locale}
        kicker={d.customerMap.kicker}
        title={d.customerMap.title}
        subtitle={d.customerMap.subtitle}
        countries={d.customerMap.countries}
        exportMarkets={d.customerMap.exportMarkets}
        regions={d.customerMap.regions}
      />

      {/* Quick inquiry — low-friction in-place short form. The hero primary CTA
          smooth-scrolls here (#quick-inquiry) instead of sending paid visitors to
          the full /contact page, where they dropped off before submitting. The
          form POSTs to /api/inquiry in place (no page jump) and is attributed with
          location="home". scroll-mt-24 clears the fixed 96px header on landing. */}
      <section id="quick-inquiry" className="scroll-mt-24 jd-sec px-6 lg:px-14 bg-white">
        <div className="max-w-2xl mx-auto">
          <p className="text-center uppercase mb-6 jd-kicker jd-light">{d.contact.kicker}</p>
          <QuickInquiry
            locale={locale}
            model="general"
            t={d.contact.quickInquiry}
            countryDict={{
              countryLabel: d.contact.formCountry,
              countrySearchPlaceholder: d.calculator.countrySearchPlaceholder,
              countryOther: d.calculator.countryOther,
            }}
            location="home"
          />
        </div>
      </section>

      {/* Contact CTA — signature orange block with white text */}
      <section className="jd-sec px-6 lg:px-14 bg-[#FFF7ED]">
        <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-[#F97316] via-[var(--jd-orange)] to-[var(--jd-orange-dark)] p-12 lg:p-20">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/10 rounded-full blur-[120px]" />
          <div className="grid lg:grid-cols-[340px_1fr] gap-12 items-center relative z-10">
            <img src="/assets/logo.png" alt="JIUDING" width={1000} height={1000} className="w-full h-auto max-w-[200px] lg:max-w-[340px] brightness-0 invert" />
            <div>
              <p className="text-white/80 uppercase jd-kicker-gap jd-kicker">{d.contact.kicker}</p>
              <h2 className="text-white jd-section">{d.contact.title}</h2>
              <p className="text-white/80 jd-lead-gap mb-8 jd-lead">{d.contact.lead}</p>
              <div className="flex gap-4 flex-wrap">
                <Link href={`/${locale}/contact`} data-umami-event="contact_click" data-umami-event-src="home" className="inline-flex min-h-14 items-center px-8 bg-white text-[var(--jd-orange)] rounded-sm jd-action hover:bg-orange-50 transition-all hover:shadow-[0_0_30px_rgba(255,255,255,0.35)]">{d.contact.email}</Link>
                <Link href={`/${locale}/contact`} data-umami-event="contact_click" data-umami-event-src="home_alt" className="inline-flex min-h-14 items-center px-8 border border-white/60 text-white rounded-sm jd-action hover:border-white hover:bg-white/10 transition-all">{d.contact.cta2}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
