import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import { locales, languageAlternates } from "@/lib/i18n";
import { BASE_URL } from "@/lib/constants";
import { ContactForm } from "./ContactForm";
import SalesContacts from "./SalesContacts";
import { CopyButton } from "../ContactContext";
import { officeTelLabel } from "../sales";
import { pageOpenGraph } from "@/lib/og";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const meta = pageSeo("contact", lang);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `${BASE_URL}/${lang}/contact`,
      languages: languageAlternates("/contact"),
    },
    openGraph: pageOpenGraph({ lang, title: meta.title, description: meta.description, url: `${BASE_URL}/${lang}/contact` }),
  };
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = lang as Locale;
  const d = await getDictionary(locale);

  // Per owner decision (2026-11-30): do NOT pre-fill country / dial code /
  // postal from IP or language — all three start empty and the visitor selects
  // / types them. Required validation is unchanged (name + country +
  // email-or-phone, with dial code required when a phone is given).

  return (
    <div className="py-24 px-6 lg:px-14">
      <div className="max-w-4xl mb-14">
        <p className="text-[var(--jd-red)] uppercase tracking-[0.2em] font-extrabold text-sm mb-5">{d.contact.kicker}</p>
        <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight text-balance">{d.contact.title}</h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-7 text-pretty">{d.contact.lead}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12">
        <ContactForm
          t={d.contact}
          locale={locale}
          countryDict={{
            countrySearchPlaceholder: d.contact.formTargetCountry,
            countryOther: d.calculator.countryOther,
          }}
        />

        <div className="relative overflow-hidden bg-gradient-to-br from-[#F97316] via-[var(--jd-orange)] to-[var(--jd-orange-dark)] text-white p-8 lg:p-12 rounded-lg">
          {/* Oversized semi-transparent logo watermark */}
          <img
            src="/assets/logo-mark.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -bottom-10 -right-10 w-80 lg:w-[26rem] opacity-[0.08] brightness-0 invert"
          />

          <div className="relative z-10">
            <h3 className="text-2xl font-bold mb-6">Jiuding Radiator</h3>

            {/* Sales team — single source of truth, shared with the floating
                ContactWidget (SALES + WeChatRow). Per-visitor rotation: only the
                visitor's assigned salesperson is shown (SalesContacts via
                useAssignedSales), matching the widget/footer.
                kevin@ is intentionally NOT shown here (Kathy 2026-11-30); the
                backend still emails kevin@ unchanged. */}
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/70 mb-3">
              {d.contactWidget.emailLabel}
            </p>
            <SalesContacts t={d.contactWidget} locale={locale} />

            <div className="space-y-4 text-white/85 mt-6">
            <p><strong className="text-white">{d.contact.phoneLabel}</strong>{" "}
              <a href="tel:+862269189950" className="font-semibold hover:opacity-80 transition-opacity">{officeTelLabel(locale)}</a>
              <CopyButton
                text="+862269189950"
                event="tel_copy"
                who="office"
                src="contact_page"
                className="ml-2 align-middle rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/25 transition-colors"
              />
            </p>
            <p><strong className="text-white">{d.contact.addressLabel}</strong> {d.contactWidget.address}{locale === "zh" || locale === "en" ? null : <span className="opacity-80"> (No. 9 Wuwei Road, Economic Development Zone, Ninghe District, Tianjin, China)</span>}</p>
            <p><strong className="text-white">LinkedIn:</strong>{" "}
              <a href="https://www.linkedin.com/company/tianjin-jiuding-sunshine-radiator-co-ltd/posts/?feedView=all" target="_blank" rel="noopener" className="text-white font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity">Jiuding Radiator</a>
            </p>
            <p><strong className="text-white">Facebook:</strong>{" "}
              <a href="https://www.facebook.com/profile.php?id=61551859532584" target="_blank" rel="noopener" className="text-white font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity">Jiuding Radiator</a>
            </p>
            <p><strong className="text-white">Instagram:</strong>{" "}
              <a href="https://www.instagram.com/jiudingradiator/" target="_blank" rel="noopener" className="text-white font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity">@jiudingradiator</a>
            </p>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
