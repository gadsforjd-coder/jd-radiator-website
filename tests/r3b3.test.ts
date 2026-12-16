// Audit round 3, batch 3 (UX / a11y / SEO): blog table parser, own-host link
// rewriting, first body image, sitemap source parsing + coverage, blog
// internal links. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { firstBodyImage, internalizeHref, parsePipeTable } from "../lib/blog-render.ts";
// plain .mjs helper (tests/ is excluded from tsc)
import { parseBlogPosts, parseProductSlugs, urlEntry } from "../scripts/sitemap-lib.mjs";

// --- F5-P0-03 blog pipe tables ----------------------------------------------
test("pipe table: separator-only block parses to null (no crash)", () => {
  assert.equal(parsePipeTable("|---|---|"), null);
  assert.equal(parsePipeTable("|---|\n| :-: |\n"), null);
});

test("pipe table: header + rows, separator skipped, rows padded to header width", () => {
  const t = parsePipeTable("| A | B | C |\n|---|---|---|\n| 1 | 2 |\n| x | y | z | extra |");
  assert.deepEqual(t, { head: ["A", "B", "C"], rows: [["1", "2", ""], ["x", "y", "z"]] });
});

test("pipe table: header only is a valid table with no body rows", () => {
  assert.deepEqual(parsePipeTable("| A | B |\n|---|---|"), { head: ["A", "B"], rows: [] });
});

// --- #26 own-host links ------------------------------------------------------
test("internalizeHref: own host -> same-locale path, others untouched", () => {
  assert.equal(internalizeHref("https://www.jdradiator.com", "ru"), "/ru");
  assert.equal(internalizeHref("https://jdradiator.com/", "zh"), "/zh");
  assert.equal(internalizeHref("https://jdradiator.com/products/jd-22k", "mn"), "/mn/products/jd-22k");
  assert.equal(internalizeHref("https://www.jdradiator.com/en/faq#q1", "ru"), "/en/faq#q1");
  assert.equal(internalizeHref("https://jdradiator.com.evil.example/x", "en"), "https://jdradiator.com.evil.example/x");
  assert.equal(internalizeHref("https://example.com", "en"), "https://example.com");
  assert.equal(internalizeHref("/en/blog", "ru"), "/en/blog");
  assert.equal(internalizeHref("mailto:lunan@jdradiator.com", "en"), "mailto:lunan@jdradiator.com");
});

// --- F5-P1-11 Article image ----------------------------------------------------
test("firstBodyImage finds the first standalone image paragraph", () => {
  assert.equal(firstBodyImage(["no image here", "## h\n\ntext"]), null);
  assert.deepEqual(firstBodyImage(["intro", "## h\n\n![Booth](/assets/blog/a.jpg)\n\nmore", "![B](/b.jpg)"]), {
    src: "/assets/blog/a.jpg",
    alt: "Booth",
  });
});

// --- F1-P1-11 / F1-P1-12 / S3 sitemap sources -----------------------------------
const blogSrc = readFileSync("lib/blog.ts", "utf8");
const productsSrc = readFileSync("lib/products.ts", "utf8");

test("sitemap parser: every blog post and product is found, order-independent", () => {
  const posts = parseBlogPosts(blogSrc);
  const declared = (blogSrc.match(/^ {4}slug:\s*"/gm) || []).length;
  assert.equal(posts.length, declared);
  assert.ok(posts.length >= 100);
  for (const p of posts) assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/);
  const synthetic = `export const blogPosts: BlogPost[] = [
  {
    date: "2026-01-02",
    locales: ["ru"],
    slug: "b",
    content: { ru: { title: "t", excerpt: "e", body: ["slug: \\"nested\\""] } },
  },
  {
    slug: "a",
    updated: "2026-03-01",
    date: "2026-01-01",
    content: {},
  },
];`;
  assert.deepEqual(parseBlogPosts(synthetic), [
    { slug: "b", date: "2026-01-02", locales: ["ru"] },
    { slug: "a", date: "2026-01-01", updated: "2026-03-01" },
  ]);
  assert.ok(parseProductSlugs(productsSrc).length >= 35);
});

test("sitemap parser fails loudly instead of emitting an empty blog list", () => {
  assert.throws(() => parseBlogPosts("export const x = 1;"));
  assert.throws(() => parseBlogPosts(`export const blogPosts = [\n  {\n    slug: "a",\n    content: {},\n  },\n];`));
  assert.throws(() => parseProductSlugs("nothing"));
});

test("sitemap entry: hreflang limited to published locales, lastmod when known", () => {
  const xml = urlEntry({
    baseUrl: "https://jdradiator.com",
    lang: "ru",
    path: "/blog/x",
    changefreq: "monthly",
    priority: "0.6",
    available: ["ru"],
    lastmod: "2026-12-01",
  });
  assert.match(xml, /<loc>https:\/\/jdradiator.com\/ru\/blog\/x<\/loc>/);
  assert.match(xml, /hreflang="ru-KZ"/);
  assert.doesNotMatch(xml, /hreflang="en"|x-default|zh-CN/);
  assert.match(xml, /<lastmod>2026-12-01<\/lastmod>/);
});

test("committed sitemaps cover every product, post and the brand-protection page", () => {
  const posts = parseBlogPosts(blogSrc);
  const slugs = parseProductSlugs(productsSrc);
  for (const lang of ["en", "zh", "ru", "mn", "es"]) {
    const xml = readFileSync(`public/sitemap-${lang}.xml`, "utf8");
    assert.ok(xml.includes(`<loc>https://jdradiator.com/${lang}/brand-protection</loc>`), `${lang} brand-protection`);
    for (const s of slugs) assert.ok(xml.includes(`/${lang}/products/${s}</loc>`), `${lang} product ${s}`);
    for (const p of posts) {
      if (p.locales && !p.locales.includes(lang)) continue;
      assert.ok(xml.includes(`/${lang}/blog/${p.slug}</loc>`), `${lang} post ${p.slug}`);
    }
  }
});

// --- broken internal links in blog bodies -----------------------------------------
test("blog bodies: every same-site link points at an existing page / product / post / file", () => {
  const blogSlugs = new Set(parseBlogPosts(blogSrc).map((p: { slug: string }) => p.slug));
  const productSlugs = new Set(parseProductSlugs(productsSrc));
  const pages = new Set(
    readdirSync("app/[lang]", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  );
  const bad: string[] = [];
  for (const m of blogSrc.matchAll(/\]\((\/[^)\s]*)\)/g)) {
    const url = m[1].split("#")[0].split("?")[0];
    const [lang, page, slug] = url.split("/").filter(Boolean);
    if (!["en", "zh", "ru", "mn", "es"].includes(lang)) {
      if (!existsSync(`public${url}`)) bad.push(m[1]);
      continue;
    }
    if (!page) continue;
    if (!pages.has(page)) bad.push(m[1]);
    else if (page === "blog" && slug && !blogSlugs.has(slug)) bad.push(m[1]);
    else if (page === "products" && slug && !productSlugs.has(slug)) bad.push(m[1]);
  }
  assert.deepEqual([...new Set(bad)], []);
});

// --- B04 / F5-P1-09 / F5-P1-10 language switch keeps controlled context ----------
import { switchLocaleHref } from "../lib/lang-switch.ts";

test("language switch: swaps the locale segment, keeps mode/anchor, drops other query", () => {
  assert.equal(switchLocaleHref("/zh/calculator", "?mode=watts&utm_source=x", "", "ru"), "/ru/calculator?mode=watts");
  assert.equal(switchLocaleHref("/en/products/jd-22k", "", "#sizer-watts", "mn"), "/mn/products/jd-22k#sizer-watts");
  assert.equal(switchLocaleHref("/en", "", "", "zh"), "/zh");
  assert.equal(switchLocaleHref("/en/products", "?mode=room", "#panel", "es"), "/es/products#panel");
  assert.equal(switchLocaleHref("/en/faq", "", "#<img>", "ru"), "/ru/faq");
});

test("language switch: ?msg kept only on /contact and only as plain plan text", () => {
  const plan = "Нужен: JD-22K 500×1000×100 mm, 1 400 W";
  const out = new URL(switchLocaleHref("/ru/contact", `?msg=${encodeURIComponent(plan)}`, "", "en"), "https://x");
  assert.equal(out.pathname, "/en/contact");
  assert.equal(out.searchParams.get("msg"), plan);
  assert.equal(switchLocaleHref("/en/contact", "?msg=mail%20me%20a%40b.com", "", "ru"), "/ru/contact");
  assert.equal(switchLocaleHref("/en/contact", "?msg=see%20https%3A%2F%2Fevil.example", "", "ru"), "/ru/contact");
  assert.equal(switchLocaleHref("/en/about", "?msg=JD-22K", "", "ru"), "/ru/about");
});
