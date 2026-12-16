// Pure helpers for rendering blog bodies (app/[lang]/blog/[slug]/page.tsx).
// No imports, so `node --test` can load it. Audit round 3 batch 3.

export interface PipeTable {
  head: string[];
  rows: string[][];
}

const SEPARATOR_ROW = /^\|[\s|:-]+\|$/;

function tableCells(row: string): string[] {
  return row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

/**
 * Parse a Markdown pipe table: first non-separator row = header, "|---|"
 * separator rows are skipped. Returns null when nothing but separator /
 * blank rows remain (audit F5-P0-03: the renderer used to call head.map on
 * undefined and crash the whole article).
 */
export function parsePipeTable(block: string): PipeTable | null {
  const rows = block
    .split("\n")
    .map((row) => row.trim())
    .filter((row) => row && !SEPARATOR_ROW.test(row))
    .map(tableCells);
  if (rows.length === 0) return null;
  const [head, ...body] = rows;
  // Body rows padded / trimmed to the header width so every column lines up.
  const width = head.length;
  const normalized = body.map((r) => (r.length >= width ? r.slice(0, width) : [...r, ...Array(width - r.length).fill("")]));
  return { head, rows: normalized };
}

const OWN_HOST = /^https?:\/\/(?:www\.)?jdradiator\.com(?=[/?#]|$)/i;
const LOCALE_PREFIX = /^\/(en|zh|ru|mn|es)(?=[/?#]|$)/;

/**
 * Links to our own site written as absolute URLs ("https://www.jdradiator.com",
 * "https://jdradiator.com/products") go through a www→apex 308 and then the
 * root→locale redirect (audit #26). Rewrite them to a same-site path in the
 * reader's locale; paths that already carry a locale are kept as they are.
 * Anything else is returned unchanged.
 */
export function internalizeHref(href: string, locale: string): string {
  const m = href.match(OWN_HOST);
  if (!m) return href;
  let rest = href.slice(m[0].length);
  if (rest === "" || rest === "/") return `/${locale}`;
  if (!rest.startsWith("/")) rest = `/${rest.replace(/^\/?/, "")}`;
  if (LOCALE_PREFIX.test(rest)) return rest;
  return `/${locale}${rest}`;
}

/** First "![alt](src)" image in a post body (for Article / Open Graph images). */
export function firstBodyImage(body: readonly string[]): { src: string; alt: string } | null {
  for (const entry of body) {
    for (const para of entry.split(/\n{2,}/)) {
      const m = para.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (m) return { src: m[2], alt: m[1] };
    }
  }
  return null;
}
