// 运输物流 inquiry filter (珊 2026-12-30: 「以后凡是运输物流，都拦截」, after
// INQ-20261230-030833-6B — N1118 Cargo, a China–Russia cargo firm touting
// sample transport).
//
// A submission is judged 运输物流 only when the SENDER is a transport/logistics
// business:
//   1. the company name or the email (local part + domain) contains a
//      transport/logistics word, or
//   2. the message has the sender introducing themselves as one ("we are a
//      logistics company", "我们是专业物流", "мы — карго компания") or pitching
//      such services ("we offer freight forwarding services").
// A buyer merely asking about freight ("quote CIF Almaty, shipping by rail",
// "海运多少钱", "стоимость доставки") never matches. Anything uncertain is NOT
// blocked — 宁可漏拦不误拦.

export type LogisticsHit = {
  field: "公司名" | "邮箱" | "留言";
  term: string;
};

// Words that identify the sender as a transport/logistics business when they
// appear in the company name or the email address.
const ID_TERMS: { term: string; re: RegExp }[] = [
  { term: "cargo", re: /cargo/i },
  { term: "logistics", re: /logisti[ck]/i },
  { term: "freight", re: /freight/i },
  { term: "forwarder", re: /forwarder/i },
  { term: "forwarding", re: /forwarding/i },
  { term: "shipping agent", re: /shipping[\s._-]*agen/i },
  { term: "express delivery", re: /express[\s._-]*deliver/i },
  { term: "货运", re: /货运/ },
  { term: "物流", re: /物流/ },
  { term: "货代", re: /货代/ },
  { term: "运输公司", re: /运输公司/ },
  { term: "专线", re: /专线/ },
  { term: "карго", re: /карго/i },
  { term: "логистик", re: /логисти[кч]/i },
  { term: "грузоперевоз", re: /грузоперевоз/i },
  { term: "экспедир", re: /экспеди[рт]/i },
  { term: "доставка грузов", re: /доставк\S*\s+груз/i },
];

// Message patterns. Gaps between the subject and the business word never cross
// punctuation, so "We are a distributor. What is the freight cost?" (two
// clauses) cannot match, and the business word must be framed as an identity
// (…company / forwarder / agent) or a service on offer — never as a cost the
// visitor is asking about.
const W = "[^\\s.,;:!?。，；：！？]+"; // one word, no punctuation
const EN_ID =
  "(?:(?:cargo|logistics?|freight|forwarding|shipping|express\\s+delivery|transport(?:ation)?)\\s+(?:company|firm|agency|agent|provider|service\\s+provider|group|team)|(?:freight\\s+)?forwarder|shipping\\s+agen(?:t|cy))";
const EN_SVC =
  "(?:cargo|logistics?|freight(?:\\s+forwarding)?|forwarding|shipping\\s+agency|express\\s+delivery)\\s+(?:services?|solutions?)";
const ZH_BIZ = "(?:货运|物流|货代|运输公司|专线)";
const RU_ID =
  "(?:карго|логистическ\\S*\\s+компани\\S*|транспортн\\S*\\s+компани\\S*|экспедитор\\S*|транспортно-экспедиционн\\S*)";
const RU_BIZ = "(?:карго|логистик\\S*|грузоперевоз\\S*|экспедирован\\S*|доставк\\S*\\s+груз\\S*)";

const MSG_PATTERNS: RegExp[] = [
  // we are / I am / this is … (≤5 words, same clause) … logistics company / forwarder
  new RegExp(`\\b(?:we\\s+are|we're|i\\s+am|i'm|this\\s+is)(?:\\s+${W}){0,5}?\\s+${EN_ID}\\b`, "i"),
  // NOTE: no "our … forwarder / logistics company" pattern — buyers write
  // "our forwarder will collect in Tianjin" all the time.
  // we offer / provide / specialize in … (≤4 words) … freight forwarding services
  new RegExp(`\\bwe\\s+(?:can\\s+)?(?:offer|provide|specialize\\s+in|specialise\\s+in)(?:\\s+${W}){0,4}?\\s+${EN_SVC}\\b`, "i"),
  // 我们是/我司是/本公司是/我们专业/我们专注 … (同一分句) 物流/货运/货代/专线
  new RegExp(`(?:我们是|我司是|本公司是|我们专业|我们专注|我司专业|我司专注|本公司专业|本公司专注|我司主营|本公司主营)[^\\s。，；！？,.;!?]{0,15}?${ZH_BIZ}`),
  // 提供…物流/货运/货代服务
  new RegExp(`提供[^\\s。，；！？,.;!?]{0,12}?${ZH_BIZ}[^\\s。，；！？,.;!?]{0,4}?服务`),
  // мы (—) … (≤3 words, same clause) карго / логистическая компания / экспедиторы
  new RegExp(`(?:^|[^\\p{L}])мы(?:\\s*[—–-])?(?:\\s+${W}){0,3}?\\s+${RU_ID}`, "iu"),
  // мы занимаемся грузоперевозками / логистикой / доставкой грузов
  new RegExp(`(?:^|[^\\p{L}])мы\\s+(?:\\S+\\s+)?занимаемся\\s+(?:${W}\\s+){0,2}?${RU_BIZ}`, "iu"),
  // наша карго / логистическая / транспортная компания
  new RegExp(`(?:^|[^\\p{L}])наш[аеи]?\\s+(?:карго|логистическ\\S*|транспортн\\S*|экспедиторск\\S*)\\s+(?:компани\\S*|фирм\\S*|служб\\S*)`, "iu"),
  // предлагаем / оказываем услуги … доставки грузов / логистики / карго
  new RegExp(`(?:предлагаем|оказываем|предоставляем)\\s+(?:${W}\\s+){0,2}?услуг\\S*\\s+(?:${W}\\s+){0,2}?${RU_BIZ}`, "iu"),
];

function firstIdTerm(s: string): string | null {
  if (!s) return null;
  for (const { term, re } of ID_TERMS) if (re.test(s)) return term;
  return null;
}

export function detectLogistics(b: {
  company?: string;
  email?: string;
  message?: string;
}): LogisticsHit | null {
  const company = (b.company || "").trim();
  const email = (b.email || "").trim();
  const message = (b.message || "").trim();

  const c = firstIdTerm(company);
  if (c) return { field: "公司名", term: c };

  const e = firstIdTerm(email);
  if (e) return { field: "邮箱", term: e };

  for (const re of MSG_PATTERNS) {
    const m = message.match(re);
    if (m) return { field: "留言", term: m[0].trim().slice(0, 60) };
  }
  return null;
}

// The 台账 「通知是否送达」 value for a blocked lead. Never contains 「待发送」,
// so the resend patrol leaves it alone; the daily report counts rows whose
// value starts with LOGISTICS_STATUS.
export const LOGISTICS_STATUS = "无效·运输物流";

export function logisticsLedgerNote(hit: LogisticsHit): string {
  return `${LOGISTICS_STATUS} · 命中${hit.field}「${hit.term}」`;
}
