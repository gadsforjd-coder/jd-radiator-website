import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/i18n";
import HelpContacts from "./HelpContacts";
import { parseInquiryFrom, inquiryReturnPath } from "@/lib/inquiry-from";

// Landing page for a native (no-JS) inquiry-form submit — see
// app/api/inquiry/nojs/route.ts. Not a content page: kept out of the index.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const d = await getDictionary(lang as Locale);
  return {
    title: d.inquiryHelp.title,
    robots: { index: false, follow: true },
  };
}

export default async function InquiryHelpPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { lang } = await params;
  // ?from= names the originating form (whitelisted → fixed same-site path).
  const from = parseInquiryFrom((await searchParams).from);
  const locale = lang as Locale;
  const d = await getDictionary(locale);
  const t = d.inquiryHelp;

  return (
    <div className="py-24 px-6 lg:px-14">
      <div className="max-w-3xl">
        <h1 className="text-3xl lg:text-5xl font-bold leading-tight tracking-tight text-balance">{t.title}</h1>
        <p className="text-xl text-gray-500 leading-relaxed mt-6 text-pretty">{t.lead}</p>
      </div>

      <div className="max-w-xl mt-10 bg-[var(--jd-orange)] text-white p-8 rounded-lg">
        <HelpContacts
          emailLabel={d.contactWidget.emailLabel}
          whatsappLabel={d.contactWidget.whatsappLabel}
          phoneLabel={d.contactWidget.officeLabel}
          locale={locale}
        />
      </div>

      <Link
        href={inquiryReturnPath(locale, from)}
        className="inline-block mt-8 text-[var(--jd-red)] font-semibold hover:underline"
      >
        {t.retry}
      </Link>
    </div>
  );
}
