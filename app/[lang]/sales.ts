// Single source of truth for the sales contacts (moved out of ContactWidget so
// ContactContext can read it without an import cycle).
// Sales contacts. `wa` is the WhatsApp number in wa.me format (digits only,
// incl. country code); `tel` is the dial string.
// Exported as the SINGLE source of truth for sales contacts, reused by the
// contact page's right-hand info block (contact/page.tsx) so the two surfaces
// never drift. The WhatsApp button renders only the "WhatsApp" label (no number)
// but keeps the wa.me link — the contact page follows the same rule.
export const SALES = [
  {
    name: "Lu Nan",
    // kevin@ removed from the public widget (Kathy 2026-11-30).
    emails: ["lunan@jdradiator.com"],
    tel: "+8618612430813",
    telLabel: "+86 186 1243 0813",
    wa: "8617742252991",
    waLabel: "+86 177 4225 2991",
    wechat: "Ln_sports_",
  },
  {
    name: "Jason",
    emails: ["wubao160808@foxmail.com"],
    tel: "+8613311319595",
    telLabel: "+86 133 1131 9595",
    wa: "8613311319595",
    waLabel: "+86 133 1131 9595",
    wechat: "wu13311319595",
  },
  {
    name: "Steven",
    emails: ["jd@jlsdsrq.com"],
    tel: "+8618802231044",
    telLabel: "+86 188 0223 1044",
    wa: "8618802231044",
    waLabel: "+86 188 0223 1044",
    wechat: "Steven-CN188",
  },
] as const;

// Visible name per page language (Kathy: customer-facing text follows the page
// language). Analytics / ledger keep the Latin `name` so reports don't split.
const LOCAL_NAMES: Record<string, Partial<Record<string, string>>> = {
  "Lu Nan": { zh: "鲁楠", ru: "Лу Нань", mn: "Лу Нань" },
};
export function salesDisplayName(name: string, locale: string): string {
  return LOCAL_NAMES[name]?.[locale] ?? name;
}

// Office hotline as shown to visitors: domestic format on zh pages,
// international format everywhere else (Kathy 2026-12-16). tel: links always
// use +862269189950.
export function officeTelLabel(locale: string): string {
  return locale === "zh" ? "022-6918 9950" : "+86-22-6918 9950";
}
