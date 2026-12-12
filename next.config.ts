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
