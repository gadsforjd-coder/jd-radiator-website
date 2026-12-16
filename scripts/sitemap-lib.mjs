// Pure helpers for scripts/generate-sitemaps.mjs (importable from tests).
// Audit F1-P1-11 / F1-P1-12 / S3: the old single regex depended on the
// slug → date → locales field order and an empty catch silently produced a
// sitemap without blog posts. Each post object is now parsed on its own and
// any inconsistency throws, so the build (prebuild hook) fails loudly.

/** Product slugs from lib/products.ts source. */
export function parseProductSlugs(src) {
  const parts = src.split("export const products");
  if (parts.length < 2) throw new Error("sitemap: `export const products` not found in lib/products.ts");
  const arr = parts[1].split("\n];")[0];
  // One product per line: `  { slug: "jd25y", category: …`.
  const slugs = [...arr.matchAll(/^\s*\{\s*slug:\s*"([^"]+)"/gm)].map((m) => m[1]);
  if (slugs.length === 0) throw new Error("sitemap: no product slugs parsed");
  const declared = (arr.match(/\bslug:\s*"/g) || []).length;
  if (declared !== slugs.length) throw new Error(`sitemap: parsed ${slugs.length} products but found ${declared} slugs`);
  if (new Set(slugs).size !== slugs.length) throw new Error("sitemap: duplicate product slug");
  return slugs;
}

/**
 * Blog posts from lib/blog.ts source: [{ slug, date, updated?, locales? }].
 * Top-level post fields sit at 4-space indent inside `blogPosts`; nested
 * content fields are deeper, so field order inside a post does not matter.
 */
export function parseBlogPosts(src) {
  const start = src.indexOf("export const blogPosts");
  if (start < 0) throw new Error("sitemap: `export const blogPosts` not found in lib/blog.ts");
  const end = src.indexOf("\n];", start);
  const body = src.slice(start, end < 0 ? undefined : end);
  // Each post starts with a line "  {" (2-space indent) inside the array.
  const chunks = body.split(/\n {2}\{\n/).slice(1);
  const posts = chunks.map((chunk, i) => {
    const field = (name) => chunk.match(new RegExp(`^ {4}${name}:\\s*"([^"]+)"`, "m"))?.[1];
    const slug = field("slug");
    const date = field("date");
    if (!slug || !date) throw new Error(`sitemap: blog post #${i + 1} has no slug/date at the top level`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`sitemap: blog post ${slug} has a bad date "${date}"`);
    const updated = field("updated");
    const loc = chunk.match(/^ {4}locales:\s*\[([^\]]*)\]/m);
    const locales = loc ? [...loc[1].matchAll(/"([^"]+)"/g)].map((l) => l[1]) : undefined;
    return { slug, date, ...(updated ? { updated } : {}), ...(locales ? { locales } : {}) };
  });
  const declared = (body.match(/^ {4}slug:\s*"/gm) || []).length;
  if (posts.length === 0) throw new Error("sitemap: no blog posts parsed");
  if (declared !== posts.length) {
    throw new Error(`sitemap: parsed ${posts.length} blog posts but found ${declared} top-level slugs`);
  }
  const seen = new Set();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error(`sitemap: duplicate blog slug ${p.slug}`);
    seen.add(p.slug);
  }
  return posts;
}

const REGION = { ru: ["ru-RU", "ru-BY", "ru-KZ", "ru-KG", "ru-UZ"], mn: ["mn-MN"], zh: ["zh-CN"] };

/** One <url> entry. `available` = locales the page exists in. */
export function urlEntry({ baseUrl, lang, path, changefreq, priority, available, lastmod }) {
  const links = available
    .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${baseUrl}/${l}${path}"/>`)
    .join("\n");
  // Region hreflang, mirrors REGION_HREFLANG in lib/i18n.ts (page <head> must match).
  const regionLinks = Object.entries(REGION)
    .filter(([l]) => available.includes(l))
    .flatMap(([l, codes]) => codes.map((c) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${baseUrl}/${l}${path}"/>`))
    .join("\n");
  const xDefault = available.includes("en")
    ? `    <xhtml:link rel="alternate" hreflang="x-default" href="${baseUrl}/en${path}"/>`
    : "";
  return `  <url>
    <loc>${baseUrl}/${lang}${path}</loc>
${[links, regionLinks, xDefault].filter(Boolean).join("\n")}
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}
