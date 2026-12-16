import Link from "next/link";

// Privacy-policy label + the one-line consent notice shown under every inquiry
// form (contact page, quick inquiry, collaborate). Owner 珊 approved G2
// (2026-12-16); final per-locale wording may be replaced by 店小二's text.
// Kept self-contained (no dictionary keys) so server and client forms can both
// render it with just the locale.

type Consent = { label: string; pre: string; link: string; post: string };

export const PRIVACY_TEXT: Record<string, Consent> = {
  zh: { label: "隐私政策", pre: "提交即表示您同意我们按", link: "隐私政策", post: "处理您的信息。" },
  en: { label: "Privacy Policy", pre: "By submitting, you agree that we process your information in accordance with our ", link: "Privacy Policy", post: "." },
  ru: { label: "Политика конфиденциальности", pre: "Отправляя форму, вы соглашаетесь на обработку ваших данных в соответствии с ", link: "Политикой конфиденциальности", post: "." },
  es: { label: "Política de privacidad", pre: "Al enviar, acepta que tratemos sus datos conforme a nuestra ", link: "Política de privacidad", post: "." },
  mn: { label: "Нууцлалын бодлого", pre: "Илгээснээр та манай ", link: "Нууцлалын бодлогын", post: " дагуу мэдээллээ боловсруулахыг зөвшөөрч байна." },
};

export const privacyText = (locale: string): Consent => PRIVACY_TEXT[locale] ?? PRIVACY_TEXT.en;

export default function PrivacyConsent({ locale, className = "" }: { locale: string; className?: string }) {
  const t = privacyText(locale);
  return (
    <p className={`text-xs text-gray-500 leading-relaxed mt-3 ${className}`}>
      {t.pre}
      <Link href={`/${locale}/privacy`} className="underline hover:text-[var(--jd-orange)]">
        {t.link}
      </Link>
      {t.post}
    </p>
  );
}
