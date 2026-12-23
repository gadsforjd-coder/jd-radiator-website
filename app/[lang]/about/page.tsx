import type { Metadata } from "next";
import Image from "next/image";
import { pageSeo } from "@/lib/seo";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { VRTour } from "../VRTour";
import { vrTourUrl } from "@/lib/vr";
import { pageOpenGraph } from "@/lib/og";
import { serializeJsonLd } from "@/lib/json-ld";
import Link from "next/link";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = pageSeo("about", lang);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/about`,
      languages: languageAlternates("/about"),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}/about` }),
  };
}

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  const milestones = [
    { year: "2002", text: d.about.h2002 },
    { year: "2005", text: d.about.h2005 },
    { year: "2010", text: d.about.h2010 },
    { year: "2015", text: d.about.h2015 },
    { year: "2020", text: d.about.h2020 },
    { year: "2024", text: d.about.h2024 },
  ];

  const capabilities = [
    { label: d.about.capArea, value: d.about.capAreaVal },
    { label: d.about.capLines, value: d.about.capLinesVal },
    { label: d.about.capOutput, value: d.about.capOutputVal },
    { label: d.about.capWorkers, value: d.about.capWorkersVal },
  ];

  const storyParts = [
    { h: d.about.brandStory.h1, p: d.about.brandStory.p1 },
    { h: d.about.brandStory.h2, p: d.about.brandStory.p2 },
    { h: d.about.brandStory.h3, p: d.about.brandStory.p3 },
  ];

  // zh-only current certification list (GEO W51, 2026-12-18): an authoritative,
  // citable cert summary for domestic AI answers. Wording follows the
  // credentials page (CE/EN 442, ISO 9001/14001, UKCA scoped to BSRIA-tested
  // multi-column models, GOST held — no certificate numbers). Other locales do
  // not define these keys, so nothing renders for them.
  const about = d.about as typeof d.about & {
    certListKicker?: string;
    certListTitle?: string;
    certListIntro?: string;
    certList?: { name: string; desc: string }[];
    certListNote?: string;
    certListLink?: string;
  };

  // CCTV-2 《经济半小时》 segment (broadcast 2025-09-08), one subtitled cut per
  // locale (Chinese line + locale line burned in; zh has Chinese only). Files
  // live in public/assets/video/ (H.264 720p, ~7.8 MB, faststart); the poster is
  // the 36.5 s frame (CCTV-2 logo + column fins) of the same locale's cut.
  const tv = d.about.tvVideo;
  const tvBase = `/assets/video/cctv-economic-half-hour-2025-${locale}`;
  const tvSrc = `${tvBase}.mp4`;
  const tvJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: tv.title,
    description: tv.description,
    thumbnailUrl: [`${BASE_URL}${tvBase}-poster.jpg`],
    uploadDate: "2025-09-08",
    duration: "PT2M1S",
    contentUrl: `${BASE_URL}${tvSrc}`,
    inLanguage: "zh",
    publisher: { "@type": "Organization", name: "Tianjin Jiuding Yangguang HVAC Co., Ltd.", url: BASE_URL },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(tvJsonLd) }}
      />

      {/* Hero */}
      <section className="jd-sec px-6 lg:px-14 bg-[#FFF7ED]">
        <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.about.kicker}</p>
        <h1 className="jd-title max-w-3xl text-balance">{d.about.title}</h1>
        <p className="mt-7 max-w-3xl jd-lead jd-light">{d.about.intro}</p>
      </section>

      {/* Brand Story · 九鼎由来 */}
      <section className="jd-sec-lg px-6 lg:px-14">
        <p className="uppercase jd-kicker-gap jd-kicker jd-light">{d.about.brandStory.kicker}</p>
        <h2 className="max-w-3xl jd-head jd-section">{d.about.brandStory.title}</h2>

        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Text column */}
          <div className="lg:col-span-7 space-y-10 lg:space-y-12">
            {storyParts.map((s, i) => (
              <div key={i} className="border-l-2 border-[var(--jd-orange)]/30 pl-5 lg:pl-7">
                <h3 className="flex items-baseline gap-3 text-[var(--jd-dark)] mb-3 jd-card">
                  <span className="text-[var(--jd-orange)] jd-index tabular-nums shrink-0 translate-y-[-1px]">0{i + 1}</span>
                  <span>{s.h}</span>
                </h3>
                <p className="text-[var(--jd-muted)] jd-body">{s.p}</p>
              </div>
            ))}
          </div>

          {/* Image column */}
          <figure className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-[#111]">
              <Image
                src="/assets/da-ke-ding-bright.jpg"
                alt={d.about.brandStory.title}
                width={1040}
                height={1300}
                className="w-full h-auto object-cover"
              />
            </div>
            <figcaption className="mt-3 jd-small jd-note">{d.about.brandStory.caption}</figcaption>
          </figure>
        </div>

        {/* Brand promise */}
        <div className="mt-16 lg:mt-20 max-w-5xl">
          <div className="bg-[var(--jd-cream)] border border-[#F1E7DC] rounded-2xl p-8 lg:p-12">
            <div className="lg:flex lg:items-start lg:gap-10">
              <div className="shrink-0 mb-5 lg:mb-0 lg:w-56">
                <span className="inline-block w-10 h-1 bg-[var(--jd-orange)] mb-4" />
                <p className="uppercase mb-2 jd-kicker jd-light">{d.about.brandStory.promiseLabel}</p>
                <p className="text-[var(--jd-dark)] jd-subhead">{d.about.brandStory.promiseTitle}</p>
              </div>
              <p className="text-[var(--jd-muted)] lg:flex-1 jd-body">{d.about.brandStory.promiseText}</p>
            </div>
            <p className="text-[var(--jd-muted)] jd-small mt-7 pt-6 border-t border-[#F1E7DC]">{d.about.brandStory.bridgeText}</p>
          </div>
        </div>
      </section>

      {/* CCTV-2 Economic Half Hour segment */}
      <section id="cctv" className="jd-sec px-6 lg:px-14 bg-[#FFF7ED] scroll-mt-24">
        <div className="max-w-3xl jd-head">
          <p className="uppercase jd-kicker-gap jd-kicker jd-light">{tv.kicker}</p>
          <h2 className="text-[#1E293B] jd-section">{tv.title}</h2>
        </div>
        <figure className="max-w-5xl">
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#F1E7DC] bg-[#111] shadow-[0_12px_40px_rgba(30,41,59,0.12)]">
            <video
              controls
              preload="none"
              playsInline
              poster={`${tvBase}-poster.webp`}
              aria-label={tv.title}
              className="absolute inset-0 w-full h-full object-contain"
            >
              <source src={tvSrc} type="video/mp4" />
              {tv.fallback}{" "}
              <a href={tvSrc} download>{tv.download}</a>
            </video>
          </div>
          <figcaption className="mt-3 max-w-3xl jd-small jd-note">{tv.caption}</figcaption>
        </figure>
      </section>

      {/* Capabilities */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-gray-200">
        {capabilities.map((c) => (
          <div key={c.label} className="min-w-0 py-8 px-6 sm:py-10 sm:px-9 border-b sm:border-b-0 sm:border-r border-gray-200 last:border-b-0 sm:last:border-r-0">
            <strong className="block text-[var(--jd-red)] mb-2 break-words hyphens-auto jd-value">{c.value}</strong>
            <span className="text-gray-500 break-words hyphens-auto jd-small">{c.label}</span>
          </div>
        ))}
      </section>

      {/* Current certification list (zh only) */}
      {about.certList && about.certList.length > 0 && (
        <section id="certifications" className="jd-sec px-6 lg:px-14 scroll-mt-24">
          <p className="uppercase jd-kicker-gap jd-kicker jd-light">{about.certListKicker}</p>
          <h2 className="jd-section">{about.certListTitle}</h2>
          <p className="max-w-3xl jd-lead-gap jd-head jd-lead jd-light">{about.certListIntro}</p>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {about.certList.map((c) => (
              <div key={c.name} className="bg-[#FFF7ED] border border-[#F1E7DC] p-7 rounded-lg">
                <dt className="text-[var(--jd-red)] mb-3 jd-card">{c.name}</dt>
                <dd className="text-gray-700 jd-body">{c.desc}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-3xl text-gray-500 jd-small">
            {about.certListNote}{" "}
            <Link href={`/${locale}/credentials`} className="text-[var(--jd-red)] font-semibold hover:underline">{about.certListLink} →</Link>
          </p>
        </section>
      )}

      {/* VR Factory Tour */}
      <VRTour url={vrTourUrl(locale)} t={d.vr} />

      {/* Timeline */}
      <section className="jd-sec px-6 lg:px-14">
        <h2 className="jd-head jd-section">{d.about.historyTitle}</h2>
        <div className="grid gap-0 border-l-2 border-[var(--jd-red)] ml-4 lg:ml-8">
          {milestones.map((m) => (
            <div key={m.year} className="pl-8 pb-10 last:pb-0 relative">
              <div className="absolute left-[-9px] top-1 w-4 h-4 bg-[var(--jd-red)] rounded-full" />
              <span className="text-[var(--jd-red)] jd-value">{m.year}</span>
              <p className="text-gray-600 mt-1 jd-body">{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Landmark Projects */}
      <section className="jd-sec px-6 lg:px-14 bg-[#FFF7ED]">
        <h2 className="jd-section">{d.about.landmarkTitle}</h2>
        <p className="max-w-3xl jd-lead-gap jd-head jd-lead jd-light">{d.about.landmarkIntro}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[d.about.landmark1, d.about.landmark2, d.about.landmark3, d.about.landmark4, d.about.landmark5, d.about.landmark6].map((item, i) => (
            <div key={i} className="bg-white border border-gray-200 p-7 rounded-lg">
              <span className="text-[var(--jd-red)] block mb-3 jd-index">0{i + 1}</span>
              <p className="text-gray-700 jd-body">{item}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Workshop photos — real production steps (welding → coating) */}
      <section className="jd-sec px-6 lg:px-14 bg-[#FFF7ED] text-[#1E293B]">
        <h2 className="jd-section">{d.about.processTitle}</h2>
        <p className="max-w-3xl jd-lead-gap jd-head jd-lead jd-light">{d.about.processIntro}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { img: "/assets/factory/process-01-seam-welder.jpg", caption: d.about.process1 },
            { img: "/assets/factory/process-02-seam-welding.jpg", caption: d.about.process2 },
            { img: "/assets/factory/process-03-multi-point-welding.jpg", caption: d.about.process3 },
            { img: "/assets/factory/process-04-coating-line.jpg", caption: d.about.process4 },
          ].map((p, i) => (
            <figure key={p.img} className="min-w-0 bg-white border border-[#F1E7DC] shadow-[0_4px_16px_rgba(30,41,59,0.05)] overflow-hidden">
              <div className="relative aspect-[4/3]">
                <Image src={p.img} alt={p.caption} fill className="object-cover" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
              </div>
              <figcaption className="p-5 text-[#475569] jd-small">
                <span className="block text-[var(--jd-orange)] mb-1.5 jd-index">0{i + 1}</span>
                {p.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
