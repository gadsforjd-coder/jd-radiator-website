import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      // PDFs can't carry <link rel=canonical>; Yandex Webmaster flagged the
      // certificates as "canonical not specified".
      {
        source: "/assets/certs/:file*.pdf",
        headers: [
          { key: "Link", value: '<https://jdradiator.com/assets/certs/:file*.pdf>; rel="canonical"' },
        ],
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
      // Certificate files renamed to drop certificate / report numbers (2026-12-16)
      { source: "/assets/certs/cpr-certificate-2693-0019-jddh-d-5025.pdf", destination: "/assets/certs/cpr-certificate-jddh-d-5025.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0019-jddh-d-5025-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-d-5025-1.jpg", permanent: true },
      { source: "/assets/certs/cpr-certificate-2693-0020-jddh-s-5025.pdf", destination: "/assets/certs/cpr-certificate-jddh-s-5025.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0020-jddh-s-5025-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-s-5025-1.jpg", permanent: true },
      { source: "/assets/certs/cpr-certificate-2693-0021-jddh-d-7015.pdf", destination: "/assets/certs/cpr-certificate-jddh-d-7015.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0021-jddh-d-7015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-d-7015-1.jpg", permanent: true },
      { source: "/assets/certs/cpr-certificate-2693-0022-jddh-s-7015.pdf", destination: "/assets/certs/cpr-certificate-jddh-s-7015.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0022-jddh-s-7015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jddh-s-7015-1.jpg", permanent: true },
      { source: "/assets/certs/cpr-certificate-2693-0023-jdwy-ch-22y.pdf", destination: "/assets/certs/cpr-certificate-jdwy-ch-22y.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0023-jdwy-ch-22y-1.jpg", destination: "/assets/certs/img/cpr-certificate-jdwy-ch-22y-1.jpg", permanent: true },
      { source: "/assets/certs/cpr-certificate-2693-0024-jdwy-dhe-6015.pdf", destination: "/assets/certs/cpr-certificate-jdwy-dhe-6015.pdf", permanent: true },
      { source: "/assets/certs/img/cpr-certificate-2693-0024-jdwy-dhe-6015-1.jpg", destination: "/assets/certs/img/cpr-certificate-jdwy-dhe-6015-1.jpg", permanent: true },
      {
        source: "/assets/certs/feishu-2026-06-01T08-10-54-393Z-BSRIA_Report_104719-1.pdf",
        destination: "/assets/certs/ukca-bsria-report-multicolumn-1.pdf",
        permanent: true,
      },
      {
        source: "/assets/certs/feishu-2026-06-01T08-10-45-925Z-BSRIA_Report_105549-1.pdf",
        destination: "/assets/certs/ukca-bsria-report-multicolumn-2.pdf",
        permanent: true,
      },
      {
        source: "/assets/certs/:file(feishu-.*LetterFin-JIUDING\\.pdf)",
        destination: "/en/credentials",
        permanent: true,
      },
      // Legacy downloads page superseded by the documents center
      {
        source: "/:lang(en|ru|mn|es)/downloads",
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
