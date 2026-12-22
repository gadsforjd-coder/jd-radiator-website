import "../globals.css";
import { isValidLocale, locales, type Locale } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/dictionary";
import { categoryLabels, products, getLocalizedSubtitle } from "@/lib/products";
import { BASE_URL, SITE_NAME, CANTON_FAIR_EXPIRY_MS, AQUAFLAME_EXPIRY_MS } from "@/lib/constants";
import Link from "next/link";
import { privacyText } from "@/components/PrivacyConsent";
import Image from "next/image";
import Script from "next/script";
import { LangSwitcher } from "./LangSwitcher";
import { MobileNav } from "./MobileNav";
import { ContactWidget } from "./ContactWidget";
import FooterSalesWhatsApp from "./FooterSalesWhatsApp";
import BrandNoticeBar from "./BrandNoticeBar";
import { ContactProvider, type ContactContextValue } from "./ContactContext";
import CantonFairBar from "./CantonFairBar";
import AquaflameBar from "./AquaflameBar";
import { serializeJsonLd } from "@/lib/json-ld";
import HideOnLanding from "./HideOnLanding";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

// Product categories for the "产品" nav dropdown; anchors match the id on each
// category section in app/[lang]/products/page.tsx.
const PRODUCT_CATS = ["designer", "panel", "column", "towel", "bimetal"] as const;

const organizationJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  inLanguage: locale,
  name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.",
  legalName: "Tianjin Jiuding Yangguang HVAC Co., Ltd.",
  // Former registered name (same entity, renamed 2017) — still shown on
  // Google Maps; listed so search engines reconcile the two.
  alternateName: [SITE_NAME, "九鼎散热器", "JIUDING", "天津市九鼎阳光暖通有限公司", "天津市九鼎不锈钢制品有限公司"],
  url: BASE_URL,
  logo: `${BASE_URL}/assets/logo.png`,
  foundingDate: "2002",
  description:
    "JIUDING Radiator (JIUDING) — Tianjin Jiuding Yangguang HVAC Co., Ltd. — is a family-run manufacturer of steel panel radiators, along with steel column and designer radiators, established in 2002 in Tianjin, China. Products serve residential and commercial heating markets across Europe, Russia, and Central Asia. Manufacturing is EN 442 compliant.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "No.9, Wuwei Road, Economic Development Zone",
    addressLocality: "Ninghe District, Tianjin",
    postalCode: "301500",
    addressCountry: "CN",
  },
  // Organization has no `geo`; coordinates go on its Place (factory pin on Google Maps).
  location: {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      streetAddress: "No.9, Wuwei Road, Economic Development Zone",
      addressLocality: "Ninghe District, Tianjin",
      postalCode: "301500",
      addressCountry: "CN",
    },
    geo: { "@type": "GeoCoordinates", latitude: 39.3038, longitude: 117.8007 },
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      email: ["lunan@jdradiator.com", "kevin@jdradiator.com"],
      telephone: "+86-22-69189950",
      contactType: "sales",
      availableLanguage: ["English", "Chinese", "Russian"],
    },
  ],
  sameAs: [
    "https://jdradiator.en.alibaba.com/",
    "https://www.youtube.com/@jdradiator",
    "https://t.me/jdradiator",
    "https://www.linkedin.com/company/tianjin-jiuding-sunshine-radiator-co-ltd/",
    "https://www.instagram.com/jiudingradiator/",
    "https://www.facebook.com/profile.php?id=61551859532584",
  ],
});

const websiteJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${BASE_URL}/${locale}`,
  inLanguage: locale,
  publisher: {
    "@type": "Organization",
    name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.",
  },
});

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  // Runtime guard (audit F6-P1-12): the middleware matcher skips dotted paths,
  // so e.g. "/foo.bar" reaches this layout with lang="foo.bar". Unknown
  // locales are a 404, never a crash.
  if (!isValidLocale(lang)) notFound();
  const locale: Locale = lang;
  const d = await getDictionary(locale);
  // Locale strings + slug -> "MODEL localized subtitle" map for the WhatsApp
  // prefilled greeting and the email copy buttons (see ContactContext.tsx).
  const contactCtx: ContactContextValue = {
    locale,
    greeting: d.whatsappGreeting,
    waModal: d.waModal,
    copy: d.contactWidget.copy,
    copied: d.contactWidget.copied,
    productNames: Object.fromEntries(
      products.map((p) => [p.slug, `${p.model} ${getLocalizedSubtitle(p.slug, locale)}`])
    ),
  };

  // RU/MN nav labels are far longer than EN/ZH and overflow the fixed-height
  // header row all the way through xl (verified: RU still clips at 1280 — the
  // "Расчёт" label was visible in the bug screenshot yet still cut off). For
  // those locales keep the hamburger up to 2xl and tighten spacing, instead of
  // clipping the row; the compact desktop nav only appears at >=1536.
  const wideNav = locale === "ru" || locale === "mn";

  return (
    <html lang={locale}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd(locale)) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd(locale)) }}
        />
        {/* Umami analytics — strategy="afterInteractive" so the tracker
            initialises as soon as the page is hydrated (same timing as GA4
            and Yandex Metrica in app/layout.tsx). Using raw <script defer>
            meant the tracker never fired for fast-bounce visitors on slow
            mobile connections, causing the observed ~73% session-loss in
            Yandex Direct reporting. afterInteractive uses Next.js's own
            keepalive-fetch scheduler so link/navigate events are captured
            even when the user taps away immediately after paint. */}
        <Script
          src="/tracker.js"
          data-website-id="f0fab079-cec6-4102-967d-f2ab1efe8745"
          strategy="afterInteractive"
        />
      </head>
      <body className="text-[var(--jd-dark)] bg-white overflow-x-hidden">
        <ContactProvider value={contactCtx}>
        {/* Google Tag Manager (noscript) — container GTM-MQHC2PRP. Must sit
            immediately after <body>; the head loader is in app/layout.tsx. */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-MQHC2PRP"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* Header */}
        <header className="h-[96px] fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-xl flex items-center justify-between gap-3 px-6 lg:px-14 z-50 border-b border-[#F1E7DC] shadow-[0_1px_12px_rgba(30,41,59,0.05)]">
          <Link href={`/${locale}`} className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Narrower mark below sm so the wordmark keeps clear of the language switcher at 360px. */}
            <Image src="/assets/logo-mark.png" alt="JIUDING" width={75} height={56} className="object-contain w-[52px] h-auto sm:w-[75px]" />
            <div>
              <b className="text-xl tracking-wider text-[#1E293B] whitespace-nowrap">JIUDING</b>
              <span className="block text-[var(--jd-orange)] text-[11px] tracking-[0.35em] mt-0.5 whitespace-nowrap">RADIATOR</span>
            </div>
          </Link>
          <nav className={wideNav ? "hidden 2xl:flex gap-4 text-[#1E293B]/75 jd-nav" : "hidden lg:flex gap-5 xl:gap-7 text-[#1E293B]/75 jd-nav"}>
            <div className="relative group">
              <Link href={`/${locale}/products`} className="whitespace-nowrap hover:text-[var(--jd-red)] transition-colors inline-flex items-center gap-1">
                {d.nav.products}
                <svg className="w-3 h-3 opacity-60 transition-transform group-hover:rotate-180 group-has-[:focus-visible]:rotate-180" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
              {/* Opens on hover AND on keyboard focus (:focus-visible inside, so a mouse click does not leave it open), so Tab
                  from "Products" walks into the category links (audit F6-P1-15). */}
              <div className="absolute left-0 top-full pt-3 w-56 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-y-0 transition-all duration-150">
                <div className="bg-white rounded-lg shadow-xl border border-[#F1E7DC] py-2">
                  {PRODUCT_CATS.map((cat) => (
                    <Link key={cat} href={`/${locale}/products#${cat}`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">
                      {(categoryLabels[locale] ?? categoryLabels.en)[cat]}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            {/* Nav merged 8→5 (owner 12-22): Products ▾ | Projects | Support ▾ (Documents, FAQ) | About ▾ (Company, Credentials, Blog) | Contact + calculator button. Page URLs unchanged. */}
            <Link href={`/${locale}/cases`} className="whitespace-nowrap hover:text-[var(--jd-red)] transition-colors">{d.nav.cases}</Link>
            <div className="relative group">
              {/* "Support" links to Documents so a tap on touch screens (iPad at lg) still goes somewhere; hover opens the menu. */}
              <Link href={`/${locale}/documents`} className="whitespace-nowrap hover:text-[var(--jd-red)] transition-colors inline-flex items-center gap-1">
                {d.nav.support}
                <svg className="w-3 h-3 opacity-60 transition-transform group-hover:rotate-180 group-has-[:focus-visible]:rotate-180" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
              <div className="absolute left-0 top-full pt-3 w-56 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-y-0 transition-all duration-150">
                <div className="bg-white rounded-lg shadow-xl border border-[#F1E7DC] py-2">
                  <Link href={`/${locale}/documents`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">{d.nav.documents}</Link>
                  <Link href={`/${locale}/faq`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">{d.nav.faq}</Link>
                </div>
              </div>
            </div>
            <div className="relative group">
              <Link href={`/${locale}/about`} className="whitespace-nowrap hover:text-[var(--jd-red)] transition-colors inline-flex items-center gap-1">
                {d.nav.about}
                <svg className="w-3 h-3 opacity-60 transition-transform group-hover:rotate-180 group-has-[:focus-visible]:rotate-180" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
              <div className="absolute left-0 top-full pt-3 w-56 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-y-0 transition-all duration-150">
                <div className="bg-white rounded-lg shadow-xl border border-[#F1E7DC] py-2">
                  <Link href={`/${locale}/about`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">{d.nav.company}</Link>
                  <Link href={`/${locale}/credentials`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">{d.nav.credentials}</Link>
                  <Link href={`/${locale}/blog`} className="block px-4 py-2.5 text-[#1E293B]/80 jd-nav hover:text-[var(--jd-red)] hover:bg-[#FFF7ED] transition-colors">{d.nav.blog}</Link>
                </div>
              </div>
            </div>
            <Link href={`/${locale}/contact`} className="whitespace-nowrap hover:text-[var(--jd-red)] transition-colors">{d.nav.contact}</Link>
            <Link
              href={`/${locale}/calculator`}
              aria-label={d.nav.calculator}
              title={d.nav.calculator}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--jd-red)] text-white whitespace-nowrap hover:bg-orange-700 transition-colors shadow-[0_2px_10px_rgba(234,88,12,0.35)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <path d="M8 7h8" />
                <path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01" />
              </svg>
              <span className="hidden xl:inline jd-meta">{d.nav.calculator}</span>
            </Link>
          </nav>
          <div className="flex items-center gap-2.5 shrink-0">
            <LangSwitcher current={locale} label={d.nav.language} />
            <MobileNav locale={locale} nav={d.nav} wide={wideNav} />
          </div>
        </header>

        <main className="pt-[96px]">
          {/* Canton Fair 2026 announcement bar — all locales, links to the
              locale's Canton Fair post; auto-expires after 2026-10-27 (build-
              time gate here + client-side gate inside the component). */}
          {Date.now() < CANTON_FAIR_EXPIRY_MS && (
            <CantonFairBar locale={locale} text={d.announcement.cantonFair} />
          )}
          {/* Aquaflame 2027 (Moscow) bar — ru only; auto-expires 2027-02-05 MSK. */}
          {/* Paid-ad landing pages (/ru/opt) skip both bars and the floating
              contact widget — see HideOnLanding.tsx. */}
          {locale === "ru" && Date.now() < AQUAFLAME_EXPIRY_MS && (
            <HideOnLanding>
              <AquaflameBar />
            </HideOnLanding>
          )}
          {/* Site-wide brand notice marquee (谨防仿冒 warning + trademark notice),
              all 5 locales, every page — owner 珊 2026-12-20. Replaces the
              zh-only BrandProtectionBar and the homepage TrademarkTicker. */}
          <HideOnLanding>
            <BrandNoticeBar locale={locale} warning={d.announcement.counterfeit} notice={d.announcement.trademarks} />
          </HideOnLanding>
          {children}
        </main>

        {/* Footer */}
        <footer className="bg-[#1C1310] text-gray-300 pt-18 pb-7 px-[4vw]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-14 items-start">
            <div>
              <h3 className="text-white mb-6 jd-card">{d.footer.support}</h3>
              <Link href={`/${locale}/contact`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.quote}</Link>
              <Link href={`/${locale}/products`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.productCenter}</Link>
              <Link href={`/${locale}/calculator`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.thermalTech}</Link>
              <Link href={`/${locale}/documents`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.mfg}</Link>
              <Link href={`/${locale}/collaborate`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.nav.collaborate}</Link>
            </div>
            <div>
              <h3 className="text-white mb-6 jd-card">{d.footer.aboutJiuding}</h3>
              <Link href={`/${locale}/about`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.factory}</Link>
              <Link href={`/${locale}/cases`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.projects}</Link>
              <Link href={`/${locale}/credentials`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.nav.credentials}</Link>
              <Link href={`/${locale}/trademarks`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.trademarks}</Link>
              <Link href={`/${locale}/privacy`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{privacyText(locale).label}</Link>
              <Link href={`/${locale}/contact`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.contactUs}</Link>
              <Link href={`/${locale}/products`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.oemOrders}</Link>
            </div>
            <div>
              <h3 className="text-white mb-6 jd-card">{d.footer.productsTitle}</h3>
              <Link href={`/${locale}/products/jd25y`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.designerRad}</Link>
              <Link href={`/${locale}/products/jdgz2`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.steelColumn}</Link>
              <Link href={`/${locale}/products/jd-22k`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.steelPlate}</Link>
              <Link href={`/${locale}/products/jd30slf`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.electricTowel}</Link>
              <Link href={`/${locale}/products/jdwy-c`} className="block mb-4 text-white/55 jd-body hover:text-[var(--jd-orange)] hover:translate-x-1 transition-all">{d.footer.bathroomRad}</Link>
            </div>
            <div>
              <h3 className="text-white mb-6 jd-card">{d.footer.follow}</h3>
              <div className="flex gap-4">
                <a href="https://www.linkedin.com/company/tianjin-jiuding-sunshine-radiator-co-ltd/posts/?feedView=all" target="_blank" rel="noopener" className="w-[42px] h-[42px] border border-white/25 bg-white/10 text-white rounded-full inline-grid place-items-center hover:bg-[var(--jd-orange)] hover:border-[var(--jd-orange)] hover:text-white hover:-translate-y-1 transition-all" aria-label="LinkedIn">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M4.98 3.5C4.98 4.88 3.86 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.32 8.03h4.36V23H.32V8.03zM8.1 8.03h4.18v2.04h.06c.58-1.1 2-2.26 4.12-2.26 4.4 0 5.22 2.9 5.22 6.67V23h-4.36v-7.56c0-1.8-.03-4.12-2.51-4.12-2.52 0-2.91 1.97-2.91 4V23H8.1V8.03z"/></svg>
                </a>
                <a href="https://www.facebook.com/profile.php?id=61551859532584" target="_blank" rel="noopener" className="w-[42px] h-[42px] border border-white/25 bg-white/10 text-white rounded-full inline-grid place-items-center hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white hover:-translate-y-1 transition-all" aria-label="Facebook">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg>
                </a>
                <a href="https://www.instagram.com/jiudingradiator/" target="_blank" rel="noopener" className="w-[42px] h-[42px] border border-white/25 bg-white/10 text-white rounded-full inline-grid place-items-center hover:bg-[var(--jd-orange)] hover:border-[var(--jd-orange)] hover:text-white hover:-translate-y-1 transition-all" aria-label="Instagram">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3.8A4.2 4.2 0 1 1 12 16.2 4.2 4.2 0 0 1 12 7.8zm0 2A2.2 2.2 0 1 0 12 14.2 2.2 2.2 0 0 0 12 9.8zM17.6 6.4a1 1 0 1 1-1 1 1 1 0 0 1 1-1z"/></svg>
                </a>
                <FooterSalesWhatsApp />
              </div>
            </div>
          </div>
          <div className="flex justify-between gap-6 text-white/45 border-t border-white/10 mt-14 pt-6 jd-small flex-col sm:flex-row">
            <span>{d.footer.copyright.replace("{year}", String(new Date().getFullYear()))}</span>
            <span>{d.footer.social}</span>
          </div>
          {/* ICP 备案（所有语言照抄不翻译）。公安备案号下来后在此 div 内追加「津公网安备 xxx号」+ 图标 */}
          <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-1 text-center text-white/45 jd-small mt-4">
            <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener nofollow" className="hover:text-[var(--jd-orange)] transition-colors break-all">津ICP备11001027号-5</a>
          </div>
        </footer>

        <HideOnLanding>
          <ContactWidget locale={locale} t={d.contactWidget} />
        </HideOnLanding>
        </ContactProvider>
      </body>
    </html>
  );
}
