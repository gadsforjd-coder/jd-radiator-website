// No-JS safety net for the inquiry forms (contact, product/home quick inquiry,
// collaborate). Those forms submit via fetch() and keep their submit button
// disabled until React hydrates, so this route should never see real traffic.
// It exists because a native submit must never leak contact details:
//   • the forms use method="post", so fields never land in the URL / logs;
//   • the pages themselves are static (SSG), and Vercel answers a POST to a
//     static page with a blank 405 — so the forms' `action` points HERE.
// We deliberately do NOT read or store the body (no capture path without the
// client's validation); we just send the visitor, via 303 (POST → GET), to a
// localized page that asks them to retry or to contact sales directly.
import { isValidLocale, defaultLocale } from "@/lib/i18n";
import { parseInquiryFrom } from "@/lib/inquiry-from";

function redirectToHelp(request: Request): Response {
  const url = new URL(request.url);
  const lang = url.searchParams.get("lang") || "";
  const locale = isValidLocale(lang) ? lang : defaultLocale;
  // Whitelisted form id only (contact|collaborate|product|home), so the help
  // page can link back to the right form.
  const from = parseInquiryFrom(url.searchParams.get("from"));
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/${locale}/inquiry-help?from=${from}`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export const POST = redirectToHelp;
export const GET = redirectToHelp;
