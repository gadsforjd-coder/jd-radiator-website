import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/dictionary";
import { isValidLocale } from "@/lib/i18n";
import CalculatorClient from "./CalculatorClient";

// Server wrapper (audit F4-P1-12): the calculator used to be a client page that
// rendered null until its dictionary import resolved, so the initial HTML had
// no h1 / intro for crawlers. The dictionary sections it needs are loaded here
// and passed down, so the full form is in the static HTML.
export default async function CalculatorPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isValidLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <CalculatorClient
      locale={lang}
      d={{
        calculator: dict.calculator as unknown as Record<string, string>,
        products: { sectionHeight: dict.products.sectionHeight },
      }}
    />
  );
}
