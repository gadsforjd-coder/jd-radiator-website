import type { Metadata } from "next";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { blogPosts, getPostBySlug, getPostContent, postLocales, formatPostDate } from "@/lib/blog";
import { BASE_URL, SITE_NAME } from "@/lib/constants";
import { serializeJsonLd } from "@/lib/json-ld";
import { DEFAULT_OG_IMAGE, pageOpenGraph } from "@/lib/og";
import { safeImageSrc, safeLinkHref } from "@/lib/safe-url";
import { firstBodyImage, internalizeHref, parsePipeTable } from "@/lib/blog-render";
import Link from "next/link";
import Image from "next/image";
import { imageDims } from "@/lib/imageDims";
import { notFound, redirect } from "next/navigation";

/**
 * Body entries are split on blank lines into paragraphs, which support
 * five lightweight conventions:
 *  - a paragraph starting with "## " is rendered as an <h2> subheading;
 *  - a paragraph starting with ">" is rendered as a highlighted answer/callout
 *    block (used for SEO "quick answer" blocks that target featured snippets);
 *  - a paragraph that is exactly "![alt](src)" is rendered as a full-width
 *    <figure> image (src under /public, e.g. /assets/blog/...);
 *  - inline markdown-style links "[text](/lang/path)" become <Link>s;
 *    only http(s) / mailto / tel / same-site relative targets are linked
 *    (anything else renders as plain text — audit F5-P1-02);
 *  - inline "**bold**" becomes <strong> (links inside bold are rendered too).
 *  - a paragraph whose lines all start with "|" is a pipe table
 *    (first row = header, a "|---|" separator row is skipped).
 * Absolute links to our own host are rewritten to a same-locale path (no
 * www→apex→locale redirect chain, audit #26).
 */
function InlineText({ text, locale }: { text: string; locale: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (link) {
          const safe = safeLinkHref(link[2]);
          const href = safe ? internalizeHref(safe, locale) : null;
          if (!href) return <span key={i}>{link[1]}</span>;
          return (
            <Link key={i} href={href} className="text-[var(--jd-red)] font-semibold hover:underline">
              {link[1]}
            </Link>
          );
        }
        const bold = part.match(/^\*\*([^*]+)\*\*$/);
        if (bold) {
          return <strong key={i} className="font-semibold text-gray-900"><InlineText text={bold[1]} locale={locale} /></strong>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function PipeTable({ block, locale }: { block: string; locale: string }) {
  // A block of only "|---|" rows parses to null: render nothing instead of
  // crashing the article (audit F5-P0-03).
  const table = parsePipeTable(block);
  if (!table) return null;
  return (
    <div className="my-8 overflow-x-auto">
      <table className="w-full border-collapse text-left text-base text-gray-600">
        <thead>
          <tr>
            {table.head.map((cell, i) => (
              <th key={i} scope="col" className="border-b-2 border-gray-300 px-3 py-2 font-semibold text-gray-900">
                <InlineText text={cell} locale={locale} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => (
                <td key={i} className="border-b border-gray-200 px-3 py-2">
                  <InlineText text={cell} locale={locale} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function generateStaticParams() {
  const params: { lang: string; slug: string }[] = [];
  for (const lang of locales) {
    for (const post of blogPosts) {
      if (getPostContent(post, lang)) params.push({ lang, slug: post.slug });
    }
  }
  return params;
}

/**
 * Article / og:image: the post's first body image (absolute URL), else the
 * site logo (audit F5-P1-11 — every Article used to carry only the logo).
 */
function postImage(body: readonly string[]): { url: string; alt: string } | null {
  const first = firstBodyImage(body);
  const src = first ? safeImageSrc(first.src) : null;
  if (!first || !src) return null;
  return { url: src.startsWith("/") ? `${BASE_URL}${src}` : src, alt: first.alt };
}

/** hreflang alternates limited to the locales the post is published in. */
function postAlternates(slug: string, published: readonly Locale[]): Record<string, string> {
  return Object.fromEntries(
    Object.entries(languageAlternates(`/blog/${slug}`)).filter(([, url]) =>
      published.some((l) => url.startsWith(`${BASE_URL}/${l}/`))
    )
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  const c = getPostContent(post, lang as Locale);
  if (!c) return {};
  const img = postImage(c.body);
  return {
    title: c.metaTitle ? { absolute: c.metaTitle } : c.title,
    description: c.excerpt,
    alternates: {
      canonical: `${BASE_URL}/${lang}/blog/${slug}`,
      languages: postAlternates(slug, postLocales(post)),
    },
    openGraph: pageOpenGraph({
      lang,
      title: c.metaTitle ?? c.title,
      description: c.excerpt,
      url: `${BASE_URL}/${lang}/blog/${slug}`,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      images: img ? [img] : undefined,
    }),
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const c = getPostContent(post, locale);
  // Not published in this locale (e.g. a ru-only post reached via the
  // language switcher): send the reader to this locale's blog list.
  if (!c) redirect(`/${locale}/blog`);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: c.title,
    description: c.excerpt,
    inLanguage: locale,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    image: postImage(c.body)?.url ?? DEFAULT_OG_IMAGE.url,
    author: {
      "@type": "Organization",
      name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.",
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${BASE_URL}/assets/logo.png` },
    },
    mainEntityOfPage: `${BASE_URL}/${locale}/blog/${post.slug}`,
    url: `${BASE_URL}/${locale}/blog/${post.slug}`,
  };

  // Only the post's first body image is preloaded (LCP); later ones lazy-load.
  let seenImage = false;

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />

      <article className="jd-sec px-6 lg:px-14">
        <div className="max-w-3xl mx-auto">
          <Link href={`/${locale}/blog`} className="text-[var(--jd-red)] font-bold text-sm hover:underline">{d.blog.back}</Link>
          <time dateTime={post.date} className="block text-sm text-gray-400 font-semibold mt-8">{formatPostDate(post.date, locale)}</time>
          <h1 className="jd-title mt-3">{c.title}</h1>
          <div className="mt-10">
            {c.body
              // A body entry may hold a "## heading" plus its section text
              // separated by blank lines; split so each part renders on its own.
              .flatMap((block) => block.split(/\n{2,}/))
              .map((block) => block.trim())
              .filter(Boolean)
              .map((paragraph, i) => {
              const image = paragraph.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
              // Same protocol whitelist for images (http(s) or a /path); an
              // unsafe src renders nothing rather than an <img>.
              const imageSrc = image ? safeImageSrc(image[2]) : null;
              if (image && !imageSrc) return null;
              if (image && imageSrc) {
                const wasSeen = seenImage;
                seenImage = true;
                // Local images with known dimensions go through next/image
                // with their intrinsic width/height (no layout shift, WebP/AVIF).
                // The post's first image is the LCP candidate → preloaded, not
                // lazy; later ones stay lazy. Portrait images (h > 1.2 w) are capped
                // at 360px wide so they don't take over a desktop screen — the
                // full poster is still shown, never cropped (image review 23/24).
                const dims = imageDims[imageSrc];
                if (dims) {
                  const tall = dims[1] > dims[0] * 1.2;
                  const isFirst = !wasSeen;
                  return (
                    <figure key={i} className={`my-10 ${tall ? "max-w-[360px] mx-auto" : ""}`}>
                      <Image
                        src={imageSrc}
                        alt={image[1]}
                        width={dims[0]}
                        height={dims[1]}
                        sizes={tall ? "(max-width: 407px) calc(100vw - 48px), 360px" : "(max-width: 815px) calc(100vw - 48px), 768px"}
                        {...(isFirst ? { preload: true } : { loading: "lazy" as const })}
                        className="w-full h-auto rounded-2xl border border-gray-200"
                      />
                    </figure>
                  );
                }
                return (
                  <figure key={i} className="my-10">
                    <img
                      src={imageSrc}
                      alt={image[1]}
                      loading="lazy"
                      className="w-full h-auto rounded-2xl border border-gray-200"
                    />
                  </figure>
                );
              }
              if (paragraph.split("\n").every((line) => line.trim().startsWith("|"))) {
                return <PipeTable key={i} block={paragraph} locale={locale} />;
              }
              const youtube = paragraph.match(/^@youtube\(([A-Za-z0-9_-]{6,})\)$/);
              if (youtube) {
                return (
                  <figure key={i} className="my-10">
                    <div
                      className="relative w-full overflow-hidden rounded-2xl border border-gray-200 bg-black"
                      style={{ aspectRatio: "16 / 9" }}
                    >
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${youtube[1]}`}
                        title={c.title}
                        loading="lazy"
                        allow="accelerated-sensors; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full"
                      />
                    </div>
                  </figure>
                );
              }
              return paragraph.startsWith("## ") ? (
                <h2 key={i} className="text-2xl font-bold tracking-tight mt-12 mb-5">{paragraph.slice(3)}</h2>
              ) : paragraph.startsWith(">") ? (
                <blockquote key={i} className="border-l-4 border-[var(--jd-red)] bg-gray-50 rounded-r-lg px-6 py-5 mb-8 text-lg text-gray-700 leading-relaxed">
                  <InlineText text={paragraph.replace(/^>\s?/, "")} locale={locale} />
                </blockquote>
              ) : (
                <p key={i} className="text-lg text-gray-600 leading-relaxed mb-6"><InlineText text={paragraph} locale={locale} /></p>
              );
            })}
          </div>
          {/* Bottom-of-article CTA. Products is the PRIMARY action: GEO/AI
              referral traffic lands on these posts and needs a first-class path
              into the catalog (the top-of-funnel leak — most sessions bounce
              from the landing page without reaching a product). credentials/faq
              stay as secondary trust links. */}
          <div className="flex gap-4 mt-12 flex-wrap">
            <Link href={`/${locale}/products`} className="inline-flex h-12 items-center px-6 bg-[var(--jd-red)] text-white font-extrabold rounded hover:bg-orange-700 transition-colors">{d.nav.products} →</Link>
            <Link href={`/${locale}/credentials`} className="inline-flex h-12 items-center px-6 bg-white border border-gray-300 font-extrabold rounded hover:border-gray-500 transition-colors">{d.nav.credentials}</Link>
            <Link href={`/${locale}/faq`} className="inline-flex h-12 items-center px-6 bg-white border border-gray-300 font-extrabold rounded hover:border-gray-500 transition-colors">{d.nav.faq}</Link>
          </div>
        </div>
      </article>
    </div>
  );
}
