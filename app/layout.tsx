import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { BASE_URL, SITE_NAME } from "@/lib/constants";

// viewport-fit=cover is required for env(safe-area-inset-*) to resolve to real
// values on notched iOS devices — the hero uses the bottom inset so the mobile
// stats strip is never hidden behind the Safari toolbar / home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: `${SITE_NAME} | Global Heating Solutions`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "JIUDING Radiator — family-run manufacturer of steel panel radiators, designer radiators, column radiators and heated towel rails since 2002. EN 442 compliant OEM/ODM partner for Europe, Russia and Central Asia.",
  keywords: [
    "radiator manufacturer",
    "steel panel radiator",
    "designer radiator",
    "column radiator",
    "heated towel rail",
    "OEM radiator",
    "CE EN442 radiator",
    "China radiator factory",
    "JIUDING Radiator",
  ],
  authors: [{ name: "Tianjin Jiuding Yangguang HVAC Co., Ltd." }],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    images: [{ url: "/assets/logo.png", width: 1000, height: 1000, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: BASE_URL,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      {/* Google Tag Manager — container GTM-MQHC2PRP, site-wide across all
          locales. The <body> noscript fallback lives in app/[lang]/layout.tsx.
          Google Ads (AW-18553135774) is now managed inside this GTM container,
          so it is no longer configured in the direct gtag.js block below (that
          would double-count conversions). GA4 (G-KS8QG43DVH) still fires
          directly via gtag.js; migrate it into GTM too if ever desired. */}
      <Script id="gtm-base" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-MQHC2PRP');`}
      </Script>
      {/* Google tag (gtag.js) — GA4 (G-KS8QG43DVH) only, site-wide across all locales. Google Ads moved to the GTM container above. */}
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-KS8QG43DVH"
        strategy="afterInteractive"
      />
      <Script id="ga4-gtag" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-KS8QG43DVH');
// Mirror declarative Umami click events (data-umami-event, e.g. wa_click /
// email_click / tel_click / contact_click) to GA4. Programmatic events
// (email_copy, generate_lead ...) are sent from lib/ga.ts instead.
document.addEventListener('click', function (e) {
  try {
    var el = e.target && e.target.closest && e.target.closest('[data-umami-event]');
    if (!el) return;
    var p = {};
    // Copy every data-umami-event-<key> param (who, src, mode ...) so GA gets
    // the same dimensions Umami does.
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      if (a.name.indexOf('data-umami-event-') === 0) p[a.name.slice(17).replace(/-/g, '_')] = a.value;
    }
    gtag('event', el.getAttribute('data-umami-event'), p);
  } catch (_) {}
}, true);`}
      </Script>
      {/* Yandex.Metrica — site-wide across all locales */}
      <Script id="yandex-metrica" strategy="afterInteractive">
        {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js?id=110104115","ym");
ym(110104115,"init",{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",accurateTrackBounce:true,trackLinks:true});`}
      </Script>
      <noscript>
        <div>
          <img
            src="https://mc.yandex.ru/watch/110104115"
            style={{ position: "absolute", left: "-9999px" }}
            alt=""
          />
        </div>
      </noscript>
    </>
  );
}
