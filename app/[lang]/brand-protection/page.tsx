// ============================================================================
// 品牌保护与防伪声明 (Brand Protection & Anti-Counterfeit Statement).
// Text lives in content/brand-protection/<lang>.json (zh = source of truth);
// a missing locale falls back to zh via loadBrandProtection().
//
// FACTS (LOCKED — do not alter without owner sign-off):
// - Company: 天津市九鼎阳光暖通有限公司 (原天津市九鼎不锈钢制品有限公司, 同一公司更名)
// - ®清单v2 (2026-10-08 店小二+运营 对齐定稿): exactly THREE marks may carry ®:
//   九鼎散热器®(71721073, 至2033-12-13) / 阳光九鼎®(8464198, 至2031-07-20) /
//   圆形徽标图形商标®(13503043, 续展至2035-04-13). 九鼎(13502959) /
//   MENGTELAIER MRT(6311833) are stated as "持有" + 注册号 only, no ®.
//   新鼎徽 must NOT appear with ®.
// - This page highlights key marks only; tmOthers states the full count (19)
//   and points to /trademarks + /credentials, which list every trademark of
//   the 2026-12-16 enterprise report (lib/ip-records.ts; owner 珊 2026-12-16:
//   按照报告为准，不考虑是否到期). Names follow the report (6311833 =
//   "MENGTELAIER MRT"). Nothing here may contradict that list.
// - ASHAP (65404971 / 65404971A, listed in the 2026-12-16 report): no ® on
//   this page; it appears in the report-based lists with its reg. number.
// - Scope per Lu 2026-10-09: statement + correct-logo education ONLY. No 防伪标/
//   刮码/zx3315.cn verification mechanics anywhere on the site.
// - No 防伪标 wording (removed 2026-12-16).
// - Hotline: 022-69189950 (zh) / +86-22-69189950 (other languages). Never name any other brand on this page.
// ============================================================================

import type { Metadata } from "next";
import Image from "next/image";
import { BASE_URL } from "@/lib/constants";
import { languageAlternates } from "@/lib/i18n";
import { loadBrandProtection } from "@/lib/page-content";
import { CopyEmailButton } from "../ContactContext";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = await loadBrandProtection(lang);
  return {
    title: { absolute: t.metaTitle },
    description: t.metaDesc,
    alternates: {
      canonical: `${BASE_URL}/${lang}/brand-protection`,
      languages: languageAlternates("/brand-protection"),
    },
    openGraph: pageOpenGraph({ lang, title: t.metaTitle, description: t.metaDesc, url: `${BASE_URL}/${lang}/brand-protection` }),
  };
}

const H2 = "text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 mb-4";
const P = "text-lg text-gray-600 leading-relaxed";

export default async function BrandProtectionPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = await loadBrandProtection(lang);
  return (
    <div>
      {/* Hero */}
      <section className="py-20 lg:py-24 px-6 lg:px-14 bg-gray-50">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">
          {t.kicker}
        </p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight max-w-3xl">
          {t.h1}
        </h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 max-w-3xl">{t.lead}</p>
      </section>

      <section className="py-16 lg:py-20 px-6 lg:px-14 bg-white">
        <div className="max-w-3xl mx-auto space-y-14">
          <article>
            <h2 className={H2}>{t.statementTitle}</h2>
            <p className={P}>{t.statement}</p>
          </article>

          <article>
            <h2 className={H2}>{t.tmTitle}</h2>
            <p className={`${P} mb-5`}>{t.tmIntro}</p>
            <div className="space-y-4 mb-5">
              {t.tmItems.map((tm) => (
                <div
                  key={tm.name}
                  className="border border-[#F1E7DC] bg-[var(--jd-cream)] rounded-lg p-6"
                >
                  <p className="text-lg text-gray-900 font-bold mb-1">{tm.name}</p>
                  <p className="text-gray-600 leading-relaxed">{tm.detail}</p>
                </div>
              ))}
            </div>
            <p className={P}>{t.tmOthers}</p>
          </article>

          <article>
            <h2 className={H2}>{t.identifyTitle}</h2>
            <p className={`${P} mb-6`}>{t.identify}</p>
            <div className="grid sm:grid-cols-2 gap-5">
              <figure className="border border-[#F1E7DC] rounded-lg p-6 bg-white grid place-items-center">
                <Image
                  src="/assets/old-logo-ring.jpg"
                  alt={t.ringAlt}
                  width={300}
                  height={116}
                  className="object-contain h-32 w-auto"
                />
                <figcaption className="text-gray-700 font-bold mt-4 text-center">
                  {t.ringCaption}
                  <span className="block text-sm text-gray-500 font-normal mt-1">{t.ringSub}</span>
                </figcaption>
              </figure>
              <figure className="border border-[#F1E7DC] rounded-lg p-6 bg-white grid place-items-center">
                <Image
                  src="/assets/logo-mark.png"
                  alt={t.markAlt}
                  width={260}
                  height={260}
                  className="object-contain h-32 w-auto"
                />
                <figcaption className="text-gray-700 font-bold mt-4 text-center">
                  {t.markCaption}
                  <span className="block text-sm text-gray-500 font-normal mt-1">{t.markSub}</span>
                </figcaption>
              </figure>
            </div>
          </article>

          <article>
            <h2 className={H2}>{t.marketTitle}</h2>
            <p className={P}>{t.market}</p>
          </article>

          <article>
            <h2 className={H2}>{t.reportTitle}</h2>
            <p className={P}>
              {t.report}
              {/* zh keeps the domestic 022 format; other languages dial from abroad. */}
              <a
                href={lang === "zh" ? "tel:022-69189950" : "tel:+862269189950"}
                className="text-[var(--jd-red)] font-bold whitespace-nowrap"
              >
                {lang === "zh" ? "022-69189950" : "+86-22-69189950"}
              </a>
              {t.reportEnd}
            </p>
          </article>

          <article>
            <h2 className={H2}>{t.channelsTitle}</h2>
            <ul className="text-lg text-gray-600 leading-relaxed space-y-3">
              <li>
                <strong className="text-gray-900">{t.chSite}</strong>{" "}
                {/* Visible text keeps the official domain; the link goes straight
                    to this locale's home (no www→apex→locale hops, audit #26). */}
                <a
                  href={`/${lang}`}
                  className="text-[var(--jd-red)] font-semibold underline underline-offset-2"
                >
                  https://www.jdradiator.com
                </a>
              </li>
              <li>
                <strong className="text-gray-900">{t.chEmail}</strong>{" "}
                <a href="mailto:lunan@jdradiator.com" className="underline underline-offset-2">
                  lunan@jdradiator.com
                </a>
                <CopyEmailButton email="lunan@jdradiator.com" src="brand-protection" variant="inline" />{" "}
                /{" "}
                <a href="mailto:kevin@jdradiator.com" className="underline underline-offset-2">
                  kevin@jdradiator.com
                </a>
                <CopyEmailButton email="kevin@jdradiator.com" src="brand-protection" variant="inline" />
              </li>
              <li>
                <strong className="text-gray-900">{t.chPhone}</strong>{" "}
                <a href="tel:+862269189950" className="whitespace-nowrap">
                  +86-22-69189950
                </a>
              </li>
            </ul>
          </article>
        </div>
      </section>
    </div>
  );
}
