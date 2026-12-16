import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Consolidate www onto the canonical apex domain
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.jdradiator.com" }],
        destination: "https://jdradiator.com/:path*",
        permanent: true,
      },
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
