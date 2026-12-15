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

function redirectToHelp(request: Request): Response {
  const url = new URL(request.url);
  const lang = url.searchParams.get("lang") || "";
  const locale = isValidLocale(lang) ? lang : defaultLocale;
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/${locale}/inquiry-help`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export const POST = redirectToHelp;
export const GET = redirectToHelp;
