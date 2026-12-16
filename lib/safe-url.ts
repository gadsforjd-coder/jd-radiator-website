// URL guards for content rendered from Markdown-like text (blog bodies) and
// for decoding URL path segments. Audit F5-P1-02 / F5-P1-03.
// No imports, so `node --test` can load it.

// Links: http(s), mailto, tel, or a same-site relative path / fragment.
// Images: http(s) or a same-site relative path.
// Anything else (javascript:, data:, vbscript:, "//host" protocol-relative,
// "/\host" which browsers treat as "//host", …) is rejected.
const ABSOLUTE = /^([a-z][a-z0-9+.-]*):/i;

function relativeOk(url: string): boolean {
  if (url.startsWith("//") || url.startsWith("/\\")) return false;
  return url.startsWith("/") || url.startsWith("#") || url.startsWith("./") || url.startsWith("../") || url.startsWith("?");
}

function clean(url: string): string {
  // Browsers ignore ASCII tab/newline and leading control/space characters
  // when parsing a URL scheme ("java\nscript:"), so strip them before checking.
  return url.replace(/[\u0000-\u0020\u007f]/g, "");
}

export function safeLinkHref(raw: string): string | null {
  const url = clean(raw);
  if (!url) return null;
  const m = url.match(ABSOLUTE);
  if (!m) return relativeOk(url) ? url : null;
  const scheme = m[1].toLowerCase();
  return scheme === "http" || scheme === "https" || scheme === "mailto" || scheme === "tel" ? url : null;
}

export function safeImageSrc(raw: string): string | null {
  const url = clean(raw);
  if (!url) return null;
  const m = url.match(ABSOLUTE);
  if (!m) return url.startsWith("/") && relativeOk(url) ? url : null;
  const scheme = m[1].toLowerCase();
  return scheme === "http" || scheme === "https" ? url : null;
}

/** decodeURIComponent that never throws: malformed "%" sequences return null. */
export function safeDecodeURIComponent(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}
