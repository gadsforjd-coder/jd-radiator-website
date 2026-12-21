import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import QuickInquiry from "../products/[slug]/QuickInquiry";
import SalesWaLink from "../SalesWaLink";
import OptStickyBar from "./OptStickyBar";
import OptExpoStrip from "./OptExpoStrip";
import { AQUAFLAME_EXPIRY_MS } from "@/lib/constants";

// ============================================================================
// /ru/opt — Russian WHOLESALE landing page for paid traffic (Yandex Direct /
// Google Ads). Owner 珊 approved 2026-12-21; MOQ wording «от 1 паллеты» is
// owner-set. Why: ads promise «только опт / напрямую с завода / ищем
// дилеров», but /ru/products opened on a retail-looking catalog and its quick
// form sat ~12 mobile screens down (see Yandex/Google diagnosis 2026-12-21).
//
// - Russian only: every other locale is a 404 (the language switcher maps
//   /xx/opt to /xx/products, lib/lang-switch.ts).
// - noindex,follow and NOT in the sitemaps: an ad landing page that overlaps
//   /ru/products would only be duplicate content for search engines.
// - Lead form = the shared QuickInquiry (same /api/inquiry route, same Umami
//   "inquiry" / GA4 generate_lead / Metrica reachGoal "inquiry" on a
//   server-confirmed capture), location="opt" → source "ru_opt_quick".
// - Site-wide event/brand bars and the floating widget (WeChat, Chinese map
//   buttons) are suppressed on this path — app/[lang]/HideOnLanding.tsx.
// - Copy rules: facts already published on the site only (2002 family-run,
//   CE (EN 442) / ГОСТ / ISO 9001, factory pressure test, FOB/EXW, reply in
//   24 h); no capacity / export-volume / patent claims, no competitor names,
//   real product and factory photos only (no AI images, no fair photos).
// ============================================================================

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "ru") return {};
  return {
    title: "Стальные радиаторы оптом от завода — для дилеров и застройщиков",
    description:
      "Стальные панельные и трубчатые радиаторы, полотенцесушители оптом напрямую от завода в Китае. Семейное производство с 2002 года. Минимальный заказ — от 1 паллеты. Ответ в течение 24 часов.",
    robots: { index: false, follow: true },
  };
}

// Short enough to stay one line each on a 390 px phone; `more` adds detail
// on desktop only.
const PROOFS = [
  { short: "Семейный завод в Тяньцзине с 2002 года", more: " — напрямую, без посредников" },
  { short: "Сертификаты CE (EN 442), ГОСТ, ISO 9001", more: " — документы по запросу" },
  { short: "Опрессовка каждого радиатора на заводе", more: "" },
  { short: "Поставки в Россию, Европу и Центр. Азию", more: "" },
];

const LINES = [
  {
    id: "panel",
    title: "Стальные панельные радиаторы",
    desc: "Типы 11, 21, 22, 33. Высота 300–900 мм, рабочее давление 10 бар, белый RAL 9016.",
    img: "/assets/products/jd-22k/hero.jpg",
    models: [
      { slug: "jd-11k", label: "JD-11K" },
      { slug: "jd-22k", label: "JD-22K" },
      { slug: "jd-33k", label: "JD-33K" },
    ],
  },
  {
    id: "column",
    title: "Стальные трубчатые радиаторы",
    desc: "2-, 3- и 4-колончатые. Высота 300–1800 мм, рабочее давление 10 бар, любой цвет RAL.",
    img: "/assets/products/jdgz3/hero.jpg",
    models: [
      { slug: "jdgz2", label: "JDGZ2" },
      { slug: "jdgz3", label: "JDGZ3" },
      { slug: "jdgz4", label: "JDGZ4" },
    ],
  },
  {
    id: "towel",
    title: "Водяные полотенцесушители",
    desc: "Из низкоуглеродистой стали, прямые и изогнутые. Белый, хром или цвет по RAL.",
    img: "/assets/products/jdwy-s/hero.jpg",
    models: [
      { slug: "jdwy-s", label: "JDWY(S)" },
      { slug: "jdwy-c", label: "JDWY(C)" },
      { slug: "jd30slf", label: "JD30SLF" },
    ],
  },
] as const;

const STEPS = [
  {
    title: "Запрос",
    desc: "Оставьте имя и телефон. Если уже известны модели, размеры или объём — напишите одной строкой.",
  },
  {
    title: "Ответ в течение 24 часов",
    desc: "Менеджер уточнит задачу, пришлёт оптовый прайс и нужные документы (CE / EN 442, ГОСТ).",
  },
  {
    title: "Образцы или первая партия",
    desc: "Минимальный заказ — от 1 паллеты, разные модели можно сочетать. Образцы — по согласованию.",
  },
  {
    title: "Отгрузка",
    desc: "FOB Тяньцзинь (Синьган) или EXW. Схему загрузки контейнера готовим до подтверждения заказа.",
  },
];

const WA_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const CHECK = (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 mt-[3px] shrink-0 text-[var(--jd-orange)]" aria-hidden="true">
    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
  </svg>
);

export default async function OptLandingPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (lang !== "ru") notFound();
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  // Shared quick-inquiry strings with wholesale wording for this page only.
  const formT = {
    ...d.contact.quickInquiry,
    title: "Ответим в течение 24 часов",
    contact: "* Телефон / WhatsApp / Telegram",
    requirement: "Модели, объём или город (необязательно)",
    submit: "Получить оптовый прайс",
  };

  return (
    <div>
      {/* ---------- First screen: offer + proofs + MOQ + form ---------- */}
      <section className="relative overflow-hidden bg-[#1C1310]">
        <Image
          src="/assets/factory/process-04-coating-line.jpg"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1C1310]/60 via-[#1C1310]/40 to-[#1C1310]/80" aria-hidden="true" />
        <div className="relative px-4 sm:px-6 lg:px-14 pt-4 pb-8 lg:pt-12 lg:pb-14 grid gap-5 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_440px] items-start max-w-[1400px] mx-auto">
          <div className="text-white">
            <p className="text-[var(--jd-orange)] uppercase jd-kicker mb-1.5 lg:mb-4">Только опт · напрямую с завода</p>
            <h1 className="text-white jd-title max-lg:text-[1.375rem]! max-lg:leading-[1.25]!">
              Стальные радиаторы оптом от завода — для дилеров и застройщиков
            </h1>
            <p className="mt-2.5 lg:mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--jd-red)] px-3.5 py-1 lg:py-1.5 text-[0.9375rem] lg:text-base font-bold">
              Минимальный заказ — от 1 паллеты
            </p>
            <ul className="mt-2.5 lg:mt-6 space-y-1 lg:space-y-3 text-[0.875rem] leading-snug lg:text-[1.0625rem] text-white/90">
              {PROOFS.map((p) => (
                <li key={p.short} className="flex gap-2">
                  {CHECK}
                  <span>
                    {p.short}
                    {p.more && <span className="hidden lg:inline">{p.more}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <div className="hidden lg:flex flex-wrap gap-3 mt-8">
              <SalesWaLink
                src="ru_opt_hero"
                label="Написать в WhatsApp"
                className="inline-flex items-center gap-2 min-h-11 px-5 bg-[#25D366] hover:bg-[#1ebe5d] text-white jd-action rounded transition-colors"
              >
                {WA_ICON}
              </SalesWaLink>
            </div>
          </div>
          <div id="opt-form" className="scroll-mt-28 [&_form]:p-4 lg:[&_form]:p-6 [&_form]:shadow-[0_8px_32px_rgba(0,0,0,0.35)] max-lg:[&_input]:py-2 max-lg:[&_form>fieldset>p:first-child]:text-[1.0625rem]!">
            <QuickInquiry
              locale={locale}
              model="ru-opt"
              t={formT}
              countryDict={{
                countryLabel: d.contact.formCountry,
                countrySearchPlaceholder: d.calculator.countrySearchPlaceholder,
                countryOther: d.calculator.countryOther,
              }}
              location="opt"
              compact
            />
          </div>
        </div>
      </section>

      {/* ---------- Aquaflame 2027 invitation — below the first screen;
          auto-expires 2027-02-05 00:00 MSK (build-time gate here + client gate
          inside OptExpoStrip), same constant as the site-wide AquaflameBar. */}
      {Date.now() < AQUAFLAME_EXPIRY_MS && <OptExpoStrip />}

      {/* ---------- Product lines ---------- */}
      <section className="px-4 sm:px-6 lg:px-14 py-12 lg:py-16 max-w-[1400px] mx-auto">
        <h2 className="jd-subhead mb-2">Что поставляем оптом</h2>
        <p className="text-gray-600 jd-body mb-6 max-w-3xl">
          Один поставщик — весь ассортимент стальных радиаторов. Подробные размеры и теплоотдача по EN 442 — на странице каждой модели.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {LINES.map((l) => (
            <div key={l.id} className="flex flex-col rounded-lg border border-[#F1E7DC] bg-white overflow-hidden shadow-[0_4px_16px_rgba(30,41,59,0.05)]">
              <Link href={`/${locale}/products#${l.id}`} className="relative block aspect-[4/3] bg-gradient-to-b from-[#FFF7ED] to-white">
                <Image src={l.img} alt={l.title} fill className="object-cover" sizes="(max-width: 767px) 100vw, 33vw" />
              </Link>
              <div className="p-4 lg:p-5 flex flex-col flex-1">
                <h3 className="jd-card text-[#1E293B]">{l.title}</h3>
                <p className="text-gray-600 jd-small mt-1 mb-3">{l.desc}</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {l.models.map((m) => (
                    <Link
                      key={m.slug}
                      href={`/${locale}/products/${m.slug}`}
                      className="px-3 py-1.5 rounded-full border border-[#F1E7DC] bg-[#FFF7ED] text-[var(--jd-red)] text-sm font-semibold hover:border-[var(--jd-orange)]"
                    >
                      {m.label}
                    </Link>
                  ))}
                </div>
                <Link href={`/${locale}/products#${l.id}`} className="mt-auto jd-meta text-[var(--jd-red)] font-semibold hover:underline">
                  Все модели →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How ordering works ---------- */}
      <section className="bg-[#FFF7ED] border-y border-[#F1E7DC]">
        <div className="px-4 sm:px-6 lg:px-14 py-12 lg:py-16 max-w-[1400px] mx-auto">
          <h2 className="jd-subhead mb-6">Как проходит оптовый заказ</h2>
          <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-lg bg-white border border-[#F1E7DC] p-5">
                <span className="text-[var(--jd-red)] font-black text-2xl">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="jd-card text-[#1E293B] mt-1">{s.title}</h3>
                <p className="text-gray-600 jd-small mt-1">{s.desc}</p>
              </li>
            ))}
          </ol>
          <a
            href="#opt-form"
            data-umami-event="contact_click"
            data-umami-event-src="ru_opt_steps"
            className="inline-flex items-center justify-center mt-6 min-h-12 px-6 rounded bg-[var(--jd-red)] text-white jd-action hover:bg-orange-700 transition-colors"
          >
            Получить оптовый прайс
          </a>
        </div>
      </section>

      {/* ---------- Dealers & projects ---------- */}
      <section className="px-4 sm:px-6 lg:px-14 py-12 lg:py-16 max-w-[1400px] mx-auto">
        <h2 className="jd-subhead mb-6">Дилерам и застройщикам</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-[#F1E7DC] p-5 lg:p-6">
            <h3 className="jd-card text-[#1E293B]">Дилерам и дистрибьюторам</h3>
            <ul className="mt-3 space-y-2 text-gray-700 jd-small">
              <li className="flex gap-2">{CHECK}<span>Панельные, трубчатые радиаторы и полотенцесушители у одного поставщика</span></li>
              <li className="flex gap-2">{CHECK}<span>OEM / ODM: ваш бренд, упаковка и спецификации</span></li>
              <li className="flex gap-2">{CHECK}<span>Разные модели в одной партии — от 1 паллеты</span></li>
            </ul>
          </div>
          <div className="rounded-lg border border-[#F1E7DC] p-5 lg:p-6">
            <h3 className="jd-card text-[#1E293B]">Застройщикам и монтажным компаниям</h3>
            <ul className="mt-3 space-y-2 text-gray-700 jd-small">
              <li className="flex gap-2">{CHECK}<span>Подбор типоразмеров по теплопотерям объекта</span></li>
              <li className="flex gap-2">{CHECK}<span>Теплоотдача по EN 442 (ΔT50), рабочее давление 10 бар для центрального отопления</span></li>
              <li className="flex gap-2">{CHECK}<span>Паспорта изделий и сертификаты — по запросу</span></li>
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-6">
          <Link href={`/${locale}/collaborate`} className="jd-meta text-[var(--jd-red)] font-semibold hover:underline">
            Условия сотрудничества →
          </Link>
          <Link href={`/${locale}/cases`} className="jd-meta text-[var(--jd-red)] font-semibold hover:underline">
            Реализованные проекты →
          </Link>
          <Link href={`/${locale}/credentials`} className="jd-meta text-[var(--jd-red)] font-semibold hover:underline">
            Сертификаты →
          </Link>
        </div>
      </section>

      {/* ---------- Factory (real photos, also on /about) ---------- */}
      <section className="px-4 sm:px-6 lg:px-14 pb-14 lg:pb-20 max-w-[1400px] mx-auto">
        <h2 className="jd-subhead mb-6">Наше производство</h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
          {[
            { img: "/assets/factory/process-02-seam-welding.jpg", caption: d.about.process2 },
            { img: "/assets/factory/process-04-coating-line.jpg", caption: d.about.process4 },
          ].map((f) => (
            <figure key={f.img} className="rounded-lg overflow-hidden border border-[#F1E7DC]">
              <div className="relative aspect-[16/9] bg-gray-100">
                <Image src={f.img} alt={f.caption} fill className="object-cover" sizes="(max-width: 639px) 100vw, 50vw" />
              </div>
              <figcaption className="p-3 text-gray-600 jd-small">{f.caption}</figcaption>
            </figure>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-8">
          <a
            href="#opt-form"
            data-umami-event="contact_click"
            data-umami-event-src="ru_opt_bottom"
            className="inline-flex items-center justify-center min-h-12 px-6 rounded bg-[var(--jd-red)] text-white jd-action hover:bg-orange-700 transition-colors"
          >
            Получить оптовый прайс
          </a>
          <SalesWaLink
            src="ru_opt_bottom"
            label="WhatsApp"
            className="inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded bg-[#25D366] hover:bg-[#1ebe5d] text-white jd-action transition-colors"
          >
            {WA_ICON}
          </SalesWaLink>
        </div>
      </section>

      <OptStickyBar priceLabel="Прайс" />
    </div>
  );
}
