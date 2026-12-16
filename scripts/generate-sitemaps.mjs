#!/usr/bin/env node
/**
 * Generates static per-language sitemaps in public/:
 *   sitemap-en.xml / sitemap-ru.xml / sitemap-mn.xml / sitemap-es.xml
 * plus a sitemap.xml index referencing them.
 *
 * The project deliberately uses static sitemap files (no app/sitemap.ts)
 * because of a Vercel 500 issue — keep it that way. It runs automatically
 * before every `npm run build` (prebuild hook) and fails the build if the
 * product/blog sources cannot be parsed. Manual run:
 *   node scripts/generate-sitemaps.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseBlogPosts, parseProductSlugs, urlEntry } from "./sitemap-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE_URL = "https://jdradiator.com";
const LOCALES = ["en", "ru", "mn", "es", "zh"];

const productSlugs = parseProductSlugs(readFileSync(join(ROOT, "lib/products.ts"), "utf8"));
const blogPosts = parseBlogPosts(readFileSync(join(ROOT, "lib/blog.ts"), "utf8"));
const blogLocales = Object.fromEntries(
  blogPosts.filter((p) => p.locales).map((p) => [`/blog/${p.slug}`, p.locales])
);
const blogLastmod = Object.fromEntries(blogPosts.map((p) => [`/blog/${p.slug}`, p.updated ?? p.date]));
const newestPost = blogPosts.map((p) => p.updated ?? p.date).sort().at(-1);

/** path (without locale prefix), changefreq, priority */
const pages = [
  ["", "weekly", "1"],
  ["/about", "monthly", "0.8"],
  ["/products", "monthly", "0.8"],
  ["/cases", "monthly", "0.8"],
  ["/documents", "monthly", "0.8"],
  ["/calculator", "monthly", "0.8"],
  ["/collaborate", "monthly", "0.8"],
  ["/contact", "monthly", "0.8"],
  ["/credentials", "monthly", "0.8"],
  ["/trademarks", "monthly", "0.7"],
  ["/brand-protection", "monthly", "0.6"],
  ["/faq", "monthly", "0.8"],
  ["/faq-guide", "monthly", "0.8"],
  ["/privacy", "yearly", "0.3"],
  ["/blog", "weekly", "0.8"],
  ...productSlugs.map((slug) => [`/products/${slug}`, "monthly", "0.7"]),
  ...blogPosts.map((p) => [`/blog/${p.slug}`, "monthly", "0.6"]),
];

const today = new Date().toISOString().slice(0, 10);

for (const lang of LOCALES) {
  const langPages = pages.filter(([p]) => (blogLocales[p] ?? LOCALES).includes(lang));
  const body = langPages
    .map(([path, changefreq, priority]) =>
      urlEntry({
        baseUrl: BASE_URL,
        lang,
        path,
        changefreq,
        priority,
        available: blogLocales[path] ?? LOCALES,
        lastmod: path === "/blog" ? newestPost : blogLastmod[path],
      })
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
  writeFileSync(join(ROOT, `public/sitemap-${lang}.xml`), xml);
  console.log(`public/sitemap-${lang}.xml: ${langPages.length} URLs`);
}

const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${LOCALES.map(
  (l) => `  <sitemap>
    <loc>${BASE_URL}/sitemap-${l}.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>`
).join("\n")}
</sitemapindex>
`;
writeFileSync(join(ROOT, "public/sitemap.xml"), index);
console.log(`public/sitemap.xml: index of ${LOCALES.length} sitemaps`);
