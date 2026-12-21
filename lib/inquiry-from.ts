// Which inquiry form sent a visitor to the no-JS help page
// (app/[lang]/inquiry-help), so its "back to the form" link returns them to
// the form they came from. Strict whitelist → fixed same-site paths: the
// param is never used as a URL itself, so it cannot become an open redirect.
const RETURN_PATHS = {
  contact: "/contact",
  collaborate: "/collaborate",
  product: "/products#quick-inquiry",
  home: "/#quick-inquiry",
  // RU wholesale ad landing page (ru-only route).
  opt: "/opt#opt-form",
} as const;

export type InquiryFrom = keyof typeof RETURN_PATHS;

export function parseInquiryFrom(v: unknown): InquiryFrom {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(RETURN_PATHS, v) ? (v as InquiryFrom) : "contact";
}

// Locale-prefixed return path, e.g. "/ru/collaborate".
export function inquiryReturnPath(locale: string, from: InquiryFrom): string {
  const p = RETURN_PATHS[from];
  return p.startsWith("/#") ? `/${locale}${p.slice(1)}` : `/${locale}${p}`;
}
