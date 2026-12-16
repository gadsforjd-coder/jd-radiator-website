// Serialize structured data for an inline <script type="application/ld+json">.
// Audit F5-P1-01: JSON.stringify alone leaves "</script>", "<!--" and the
// U+2028/U+2029 line separators intact, so a string containing them could end
// the script element early. Escaping them as \uXXXX keeps the JSON value
// identical for parsers (search engines read the same data) while making the
// text inert in HTML. No imports, so `node --test` can load it.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
