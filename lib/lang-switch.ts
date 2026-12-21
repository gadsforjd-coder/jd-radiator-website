// Target URL for the language switcher (audit B04 / F5-P1-09 / F5-P1-10).
// No imports, so `node --test` can load it.
//
// Only controlled context is carried over — never arbitrary query text:
//   • ?mode=watts                    (calculator "I know the watts" mode)
//   • ?msg=…  on /contact only       (the calculator's "quote this plan" text;
//                                     kept only if it is plain plan text)
//   • #anchor                        (simple ids: #sizer-watts, #panel, …)

const LOCALE_SEGMENT = /^(en|zh|ru|mn|es)$/;
const SAFE_HASH = /^#[A-Za-z0-9_-]{1,64}$/;
// Plan text = model names, sizes, numbers and words in any script; no URLs,
// angle brackets, "@" (no contact details) or control characters.
const SAFE_MSG = /^[\p{L}\p{N}\s×·/.,:;()+\-–—°%#*]{1,500}$/u;

export function switchLocaleHref(pathname: string, search: string, hash: string, locale: string): string {
  const segments = pathname.split("/");
  if (segments.length > 1 && LOCALE_SEGMENT.test(segments[1] ?? "")) segments[1] = locale;
  else segments.splice(1, 0, locale);
  let path = segments.join("/").replace(/\/+$/, "") || `/${locale}`;
  // /ru/opt (wholesale ad landing page) exists in Russian only: other
  // languages go to their product catalog instead of a 404.
  if (locale !== "ru" && path === `/${locale}/opt`) path = `/${locale}/products`;

  const from = new URLSearchParams(search);
  const keep = new URLSearchParams();
  if (from.get("mode") === "watts") keep.set("mode", "watts");
  const msg = from.get("msg");
  if (msg && /\/contact$/.test(path) && SAFE_MSG.test(msg) && !/https?:|www\./i.test(msg)) keep.set("msg", msg);
  const q = keep.toString();

  return `${path}${q ? `?${q}` : ""}${SAFE_HASH.test(hash) ? hash : ""}`;
}
