import type { NextConfig } from "next";

// Audit B13 — response security headers.
// The CSP is REPORT-ONLY: it never blocks anything, violations only appear in
// the browser console, so analytics / VR / video keep working while the
// policy is validated. Hosts are the ones the code actually loads:
//   - Umami: same-origin /tracker.js -> /api/send (proxied server-side)
//   - GA4 + GTM (+ Google Ads tags managed inside GTM): googletagmanager.com,
//     google-analytics.com, analytics.google.com, doubleclick.net,
//     googleadservices.com, google.com
//   - Yandex Metrica (+ Webvisor): mc.yandex.ru / mc.yandex.com, yastatic.net
//   - VR tour iframe: *.wasee.com (lib/vr.ts)
//   - Blog video iframe: www.youtube-nocookie.com
//   - Customer map weather: api.open-meteo.com (map data itself is bundled)
// 'unsafe-inline' is required for Next's inline bootstrap + the inline
// GTM/GA/Yandex snippets (no nonce pipeline on this static site).
// Map-app links (Google/Amap/Baidu/Tencent maps, wa.me …) are plain
// navigations, which CSP does not govern.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://mc.yandex.ru https://mc.yandex.com https://yastatic.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.doubleclick.net https://www.google.com https://google.com https://pagead2.googlesyndication.com https://mc.yandex.ru https://mc.yandex.com wss://mc.yandex.ru wss://mc.yandex.com https://api.open-meteo.com",
  "frame-src 'self' blob: https://*.wasee.com https://www.youtube-nocookie.com https://www.googletagmanager.com https://td.doubleclick.net https://*.doubleclick.net https://mc.yandex.ru https://mc.yandex.com",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const FRAME_ANCESTORS =
  "frame-ancestors 'self' https://metrika.yandex.ru https://metrika.yandex.com https://metrika.yandex.by https://metrika.yandex.kz https://metrica.yandex.com https://*.webvisor.com https://webvisor.com";

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Clickjacking guard, ENFORCED (unlike the Report-Only CSP above, where
  // frame-ancestors is ignored by browsers). Not X-Frame-Options: it cannot
  // allow-list, and Yandex Metrica Webvisor / click map frame the live site.
  { key: "Content-Security-Policy", value: FRAME_ANCESTORS },
  { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // Self-hosted Inter (type system v1.0). Files live under a versioned
      // directory (/fonts/inter-5.3.2/), so they can be cached as immutable.
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
      // Consolidate www onto the canonical apex domain
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.jdradiator.com" }],
        destination: "https://jdradiator.com/:path*",
        permanent: true,
      },
      // Former .png names of 8 JPEG files renamed to .jpg (image review 12-16):
      // keep indexed / shared image URLs alive.
      ...[
        "about-factory-aerial",
        "about-quality-testing",
        "article-surface-treatment",
        "cat-column",
        "cat-designer",
        "cat-panel",
        "hero-banner",
        "hero-manufacturing",
      ].map((n) => ({
        source: `/assets/ai-images/${n}.png`,
        destination: `/assets/ai-images/${n}.jpg`,
        permanent: true,
      })),
      // Certificate / test-report PDFs are no longer published (owner 2026-12-16:
      // originals on request). Every former URL goes to the credentials page.
      ...[
        "cpr-certificate-2693-0019-jddh-d-5025.pdf",
        "cpr-certificate-jddh-d-5025.pdf",
        "en442-test-report-jddh-d-5025.pdf",
        "cpr-certificate-2693-0020-jddh-s-5025.pdf",
        "cpr-certificate-jddh-s-5025.pdf",
        "en442-test-report-jddh-s-5025.pdf",
        "cpr-certificate-2693-0021-jddh-d-7015.pdf",
        "cpr-certificate-jddh-d-7015.pdf",
        "en442-test-report-jddh-d-7015.pdf",
        "cpr-certificate-2693-0022-jddh-s-7015.pdf",
        "cpr-certificate-jddh-s-7015.pdf",
        "en442-test-report-jddh-s-7015.pdf",
        "cpr-certificate-2693-0023-jdwy-ch-22y.pdf",
        "cpr-certificate-jdwy-ch-22y.pdf",
        "en442-test-report-jdwy-ch-22y.pdf",
        "cpr-certificate-2693-0024-jdwy-dhe-6015.pdf",
        "cpr-certificate-jdwy-dhe-6015.pdf",
        "en442-test-report-jdwy-dhe-6015.pdf",
        "feishu-2026-06-01T08-10-54-393Z-BSRIA_Report_104719-1.pdf",
        "feishu-2026-06-01T08-10-45-925Z-BSRIA_Report_105549-1.pdf",
        "ukca-bsria-report-multicolumn-1.pdf",
        "ukca-bsria-report-multicolumn-2.pdf",
        "feishu-2026-06-01T08-10-32-795Z-LetterFin-JIUDING.pdf",
        "feishu-2026-06-01T08-10-34-640Z-LetterFin-JIUDING.pdf",
      ].map((f) => ({ source: `/assets/certs/${f}`, destination: "/en/credentials", permanent: true })),
      // Thumbnails renamed to drop certificate numbers (2026-12-16)
      { source: "/assets/certs/img/cpr-certificate-2693-0019-jddh-d-5025-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-d-5025-1.jpg", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0020-jddh-s-5025-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-s-5025-1.jpg", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0021-jddh-d-7015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-d-7015-1.jpg", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0022-jddh-s-7015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-s-7015-1.jpg", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0023-jdwy-ch-22y-1.jpg", destination: "/assets/certs/img/cpr-certificate-jdwy-ch-22y-1.jpg", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0024-jdwy-dhe-6015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jdwy-dhe-6015-1.jpg", permanent: true },
      // Legacy downloads page superseded by the documents center
      {
        source: "/:lang(en|ru|mn|es|zh)/downloads",
        destination: "/:lang/documents",
        permanent: true,
      },
      // Brand-ranking page removed
      {
        source: "/:lang(en|ru|mn|es|zh)/brands",
        destination: "/:lang",
        permanent: true,
      },
      // Brand-ranking blog post removed
      {
        source: "/:lang(en|ru|mn|es|zh)/blog/steel-radiator-top-brands-2026-buying-guide",
        destination: "/:lang/blog",
        permanent: true,
      },
      // Yandex Webmaster 12-12: dead internal links still being crawled.
      // Legacy Java homepage: send to the new homepage (other .jsp stay 410 in middleware).
      {
        source: "/:lang(en|ru|mn|es|zh)/:page(default|index).jsp",
        destination: "/:lang",
        permanent: true,
      },
      {
        source: "/:page(default|index).jsp",
        destination: "/en",
        permanent: true,
      },
      // jd-23k never existed (old sitemap entry); "preload" was parsed from a
      // <link rel="preload"> tag. Both go to the product list.
      {
        source: "/:lang(en|ru|mn|es|zh)/products/:slug(jd-23k|preload)",
        destination: "/:lang/products",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
