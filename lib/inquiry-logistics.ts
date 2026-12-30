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
//
// Relaxation (店小二 2026-12-30): a company-name / email hit blocks only when
// the message shows NO purchase intent (报价/price/цена…). With intent the lead
// is pushed as usual and the 台账 notes 「疑似物流·有询价，已推送」 — real
// Central-Asian distributors are often named "XX Trade & Logistics LLP". A
// message that itself introduces a logistics business still blocks.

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
  // 我们/我司/本公司(是)(专门/主要)做/跑 … 运输/物流/货运/货代 — N1118 原文
  // 「我们是做运输的，专跑俄罗斯」 (店小二 2026-12-30; works with the company blank)
  new RegExp(`(?:我们|我司|本公司)(?:是)?(?:专门|主要|专业)?(?:做|跑)[^\\s。，；！？,.;!?]{0,4}?(?:运输|物流|货运|货代)`),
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

function firstIdTerm(raw: string): string | null {
  if (!raw) return null;
  const s = stripLogisticsPark(raw);
  for (const { term, re } of ID_TERMS) if (re.test(s)) return term;
  return null;
}

// Purchase intent (店小二 2026-12-30). 「代理」 preceded by a transport word
// (货运代理 / 物流代理 / 运输代理 / 报关代理) is the logistics service itself,
// not a dealer enquiry, so it does not count.
const PRICE_PATTERNS: RegExp[] = [
  /报价|价格|价单|询价|采购|经销|起订/,
  /(?<!货运|物流|运输|报关)代理/,
  /\bMOQ\b/i,
  /\b(?:quote|quotation|price|prices|price\s+list|purchase|order|orders|distributor|distributors|dealer|dealers)\b/i,
  /цен|прайс|закуп|дилер|дистрибьют|оптом|заказ/i,
];

// Asking to buy (店小二 2026-12-30, round 2). 「нужн」 followed in the same
// clause by a transport word ("нужна доставка груза") is a cargo pitch, not a
// buyer, so it does not count.
const BUY_PATTERNS: RegExp[] = [
  /多少钱|购买|订购|订货|批发|求购|想买/,
  /\b(?:buy|how\s+much|how\s+many\s+pcs)\b/i,
  /купить|покуп|сколько\s+стоит/i,
  /нужн(?![^.,;:!?。，；：！？]{0,25}(?:доставк|перевоз|логисти|карго|груз))/i,
];

// Our products. A product of OURS right after a transport verb in the same
// clause ("we can ship your radiators", «доставим ваши радиаторы», 运输贵司的
// 暖气片) is a carrier pitching to move them, so it does not count; "interested
// in your towel rails" / «интересуют ваши радиаторы» does (店小二 round 3).
const PRODUCT_RE =
  /暖气片|散热器|毛巾架|radiators?\b|towel[\s-]*(?:rails?|warmers?)\b|радиатор|полотенцесушител/i;
const NP = "[^.,;:!?。，；：！？\\s]+"; // one word, same clause
const ADDRESSED_PRODUCT_RE = new RegExp(
  [
    `\\b(?:ship|shipping|deliver|delivering|transport|transporting|carry|move|haul)\\s+(?:${NP}\\s+){0,2}?(?:your|you)\\s+(?:${NP}\\s+){0,2}?(?:radiators?|towel)`,
    `(?:достав|перевез|перевоз|отправ|транспортир)\\S*\\s+(?:${NP}\\s+){0,2}?ваш\\S*\\s+(?:${NP}\\s+){0,2}?(?:радиатор|полотенцесушител)`,
    `(?:运输|发运|承运|运送|配送|托运)[^\\s。，；！？,.;!?]{0,3}?(?:贵司|贵公司|你们|您们|您)的?[^\\s。，；！？,.;!?]{0,4}?(?:暖气片|散热器|毛巾架)`,
  ].join("|"),
  "giu",
);

export function mentionsProduct(message: string): boolean {
  return PRODUCT_RE.test(message.replace(ADDRESSED_PRODUCT_RE, " "));
}

export function hasPurchaseIntent(message: string): boolean {
  return (
    PRICE_PATTERNS.some((re) => re.test(message)) ||
    BUY_PATTERNS.some((re) => re.test(message)) ||
    mentionsProduct(message)
  );
}

// 「物流园(区)」 is a logistics-park project (an engineering buyer), not a
// carrier — drop it before any logistics matching (店小二 2026-12-30).
function stripLogisticsPark(s: string): string {
  return s.replace(/物流园/g, "园");
}

function messageHit(message: string): LogisticsHit | null {
  const text = stripLogisticsPark(message);
  for (const re of MSG_PATTERNS) {
    const m = text.match(re);
    if (m) return { field: "留言", term: m[0].trim().slice(0, 60) };
  }
  return null;
}

export type LogisticsVerdict =
  | { action: "block"; hit: LogisticsHit }
  | { action: "suspect"; hit: LogisticsHit } // pushed as usual, 台账 noted
  | null;

export function classifyLogistics(b: {
  company?: string;
  email?: string;
  message?: string;
}): LogisticsVerdict {
  const company = (b.company || "").trim();
  const email = (b.email || "").trim();
  const message = (b.message || "").trim();

  const c = firstIdTerm(company);
  const e = c ? null : firstIdTerm(email);
  const idHit: LogisticsHit | null = c
    ? { field: "公司名", term: c }
    : e
      ? { field: "邮箱", term: e }
      : null;

  // Message itself introduces a logistics business / pitches its services:
  // blocks, unless it also names our product (a carrier buying radiators for
  // its warehouse) — price words alone ("best price") never relax it.
  const msg = messageHit(message);
  if (msg) return mentionsProduct(message) ? { action: "suspect", hit: msg } : { action: "block", hit: msg };
  // Company / email hit: blocks only without any purchase intent.
  if (idHit) return hasPurchaseIntent(message) ? { action: "suspect", hit: idHit } : { action: "block", hit: idHit };
  return null;
}

// Blocking hit only (null for a suspect that is pushed as usual).
export function detectLogistics(b: {
  company?: string;
  email?: string;
  message?: string;
}): LogisticsHit | null {
  const v = classifyLogistics(b);
  return v?.action === "block" ? v.hit : null;
}

// The 台账 「通知是否送达」 value for a blocked lead. Never contains 「待发送」,
// so the resend patrol leaves it alone; the daily report counts rows whose
// value starts with LOGISTICS_STATUS.
export const LOGISTICS_STATUS = "无效·运输物流";

export function logisticsLedgerNote(hit: LogisticsHit): string {
  return `${LOGISTICS_STATUS} · 命中${hit.field}「${hit.term}」`;
}

// Appended to the normal delivery summary for a suspect that was pushed.
export const LOGISTICS_SUSPECT_NOTE = "疑似物流·有询价";
