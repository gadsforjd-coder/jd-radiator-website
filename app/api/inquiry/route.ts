import nodemailer from "nodemailer";

// Server-side inquiry capture. The public contact form POSTs here (same-origin,
// so the browser gets a REAL response — unlike the old direct-to-FormSubmit
// no-cors call that always showed "success" even when delivery silently failed).
//
// This route GUARANTEES the lead is captured by pushing it to Feishu (real-time
// alert + permanent record) the instant it arrives, independent of email
// deliverability. Email (SMTP via the company mailbox) is a best-effort second
// channel. FormSubmit was dropped 2026-12-09: Vercel log proved its Cloudflare
// front answered every server-side POST with a "Just a moment" 403 challenge,
// so no email had been delivered for months.
//
// Why this exists: on 2026-09-22 a real inquiry was lost because the form had
// been repointed to an un-activated FormSubmit inbox, so FormSubmit held every
// submission instead of forwarding it — and nothing was stored our side. Feishu
// capture makes lead loss impossible regardless of any email-side breakage.

// Feishu (China) by default; set FEISHU_IS_LARK=true for Lark (global).
const FEISHU_BASE =
  process.env.FEISHU_IS_LARK === "true"
    ? "https://open.larksuite.com"
    : "https://open.feishu.cn";

// Best-effort email second channel (珊 2026-12-09): sent through the company's
// Alibaba enterprise mailbox over SMTP. kevin@ is the SENDER account only; the
// inquiry goes TO lunan@ only (never back to kevin@). All values from env —
// credentials never live in code. If SMTP_USER/SMTP_PASS are unset, email is
// skipped (logged) and Feishu remains the guaranteed channel.
const SMTP_HOST = process.env.SMTP_HOST || "smtp.qiye.aliyun.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const INQUIRY_EMAIL_TO = process.env.INQUIRY_EMAIL_TO || "lunan@jdradiator.com";

type InquiryBody = {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  country?: string;
  region?: string; // province / state (optional)
  postal_code?: string; // postal / ZIP code (optional)
  dial_code?: string; // international dialing code, digits only (required when phone present)
  message?: string;
  page?: string;
  locale?: string;
  source?: string; // which form/widget produced this (e.g. "product_quick")
  attachments?: string[]; // filenames only (files themselves go via email)
  shown_sales?: string; // the salesperson this visitor saw (per-visitor rotation)
  _gotcha?: string; // honeypot: bots fill hidden fields; humans never do
};

// Per-visitor sales rotation: name by jd_sales cookie index (0|1|2). Mirrors the
// SALES order in app/[lang]/ContactWidget.tsx. Used ONLY as a server-side
// fallback when the form didn't submit `shown_sales` — the form value is primary.
const SALES_NAMES = ["Lu Nan", "Jason", "Steven"] as const;

// 台账「负责人」single-select mapping from shown_sales (销售助理 2026-12-09).
// Unknown / empty → 鲁总. 「珊」is never auto-assigned.
const OWNER_BY_SALES: Record<string, string> = {
  "Lu Nan": "鲁总",
  Jason: "Jason",
  Steven: "Steven",
};
function ownerFor(shown: string | undefined): string {
  return OWNER_BY_SALES[(shown || "").trim()] || "鲁总";
}

// Read the shown salesperson: prefer the form-submitted value, else derive it
// from the jd_sales cookie on the request (set by middleware). "" when unknown.
function shownSales(b: InquiryBody, request: Request): string {
  const fromForm = (b.shown_sales || "").trim();
  if (fromForm) return fromForm;
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)jd_sales=([0-2])(?:;|$)/);
  return m ? SALES_NAMES[Number(m[1])] : "";
}

// Compliance watch-list: when the inquiry's country/region matches any of these
// (sanctions / high-risk trade regions), the Feishu alert flags the line so the
// sales team routes it to Lu for a compliance check BEFORE quoting. Matching is
// case-insensitive substring over the combined country + region text.
const COMPLIANCE_TERMS = [
  "united kingdom",
  "uk",
  "gb",
  "英国",
  "turkey",
  "土耳其",
  "crimea",
  "克里米亚",
  "donbas",
  "donetsk",
  "luhansk",
  "顿巴斯",
];

function complianceHit(country?: string, region?: string): boolean {
  const hay = `${country || ""} ${region || ""}`.toLowerCase();
  // Word-ish boundary for the short codes "uk"/"gb" to avoid false positives
  // inside other words; full names use plain substring.
  return COMPLIANCE_TERMS.some((term) => {
    if (term === "uk" || term === "gb") {
      return new RegExp(`\\b${term}\\b`).test(hay);
    }
    return hay.includes(term);
  });
}

// Compose the displayed phone: "+{dial_code} {phone}" when a dial code is
// present, else just the raw phone. Digits-only guard on the dial code.
function fmtPhone(b: InquiryBody): string {
  const phone = (b.phone || "").trim();
  if (!phone) return "";
  const dc = (b.dial_code || "").replace(/[^\d]/g, "");
  return dc ? `+${dc} ${phone}` : phone;
}

async function feishuToken(): Promise<string | null> {
  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;
  if (!appId || !appSecret) return null;
  try {
    const res = await fetch(
      `${FEISHU_BASE}/open-apis/auth/v3/tenant_access_token/internal`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
      },
    );
    const data = (await res.json()) as { tenant_access_token?: string };
    return data.tenant_access_token ?? null;
  } catch {
    return null;
  }
}

// ── 落库先行 (persist-first) ──────────────────────────────────────────────
// Lu's #1 requirement: the lead must land in a durable store (a Feishu Bitable
// 台账) BEFORE any notification is attempted, so a lead is never lost even if
// every notification channel fails. We create the record up front, then update
// its 「通知是否送达」cell afterwards with the per-channel delivery results.
//
// Uses the same app-token (tenant_access_token) as the IM push. Requires two
// env vars pointing at the Base + table. Either naming convention is accepted,
// so whichever the operator sets works:
//   FEISHU_BITABLE_APP_TOKEN  (or FEISHU_INQUIRY_BITABLE_APP_TOKEN) — Base app_token
//   FEISHU_BITABLE_TABLE_ID   (or FEISHU_INQUIRY_BITABLE_TABLE_ID)  — target table id
// plus the website's Feishu app having bitable write scope AND access to that
// Base. If any of that is missing we log a NON-SECRET warning and return null —
// the request still proceeds (notifications are attempted), but `bitable` will
// be false in the response so the gap is visible.

// Resolve the Base app_token / table_id from either env var name. Returns
// [appToken, tableId], each possibly undefined when unconfigured.
function bitableEnv(): [string | undefined, string | undefined] {
  const appToken =
    process.env.FEISHU_BITABLE_APP_TOKEN ||
    process.env.FEISHU_INQUIRY_BITABLE_APP_TOKEN;
  const tableId =
    process.env.FEISHU_BITABLE_TABLE_ID ||
    process.env.FEISHU_INQUIRY_BITABLE_TABLE_ID;
  return [appToken, tableId];
}

type BitableFields = Record<string, string>;

function bitableFields(b: InquiryBody, iso: string, id: string): BitableFields {
  return {
    询盘ID: id,
    "时间(UTC)": iso,
    姓名: b.name || "",
    邮箱: b.email || "",
    电话: fmtPhone(b),
    国家: b.country || "",
    地区: b.region || "",
    邮编: b.postal_code || "",
    公司: b.company || "",
    来源页: `${b.page || ""}${b.locale ? ` (${b.locale})` : ""}${
      b.source ? ` [${b.source}]` : ""
    }`.trim(),
    // NOTE: 展示销售 is intentionally NOT written to the Bitable 台账 — adding an
    // unknown field to records/create would fail the whole 落库. It is surfaced
    // in the Feishu card + email instead (see fmtAlert / sendEmail).
    留言: (b.message || "").trim(),
    通知是否送达: "待发送",
    // Base field defaults are empty, so the website sets them (销售助理 12-09).
    跟进状态: "待跟进",
    负责人: ownerFor(b.shown_sales),
  };
}

// Create the 台账 record. Returns the new record_id on success, or null (the
// lead is then only in the notification channels — surfaced via `bitable:false`).
async function bitableCreate(
  token: string,
  fields: BitableFields,
): Promise<string | null> {
  const [appToken, tableId] = bitableEnv();
  if (!appToken || !tableId) {
    console.warn(
      "[inquiry] Bitable not configured — lead not persisted to DB; relying on IM/email notifications (set FEISHU_BITABLE_APP_TOKEN + FEISHU_BITABLE_TABLE_ID to enable 落库)",
    );
    return null;
  }
  try {
    const res = await fetch(
      `${FEISHU_BASE}/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields }),
      },
    );
    const data = (await res.json()) as {
      code?: number;
      msg?: string;
      data?: { record?: { record_id?: string } };
    };
    if (data.code !== 0) {
      console.warn(
        `[inquiry] Bitable 落库 create failed: code=${data.code} msg=${data.msg || ""}`,
      );
      return null;
    }
    return data.data?.record?.record_id ?? null;
  } catch (e) {
    console.warn(
      `[inquiry] Bitable 落库 create error: ${(e as Error).message || "unknown"}`,
    );
    return null;
  }
}

// After notifications run, write the delivery outcome back to the record's
// 「通知是否送达」cell. Best-effort: a failure here never affects the response.
async function bitableUpdateDelivery(
  token: string,
  recordId: string,
  summary: string,
): Promise<void> {
  const [appToken, tableId] = bitableEnv();
  if (!appToken || !tableId) return;
  try {
    await fetch(
      `${FEISHU_BASE}/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/${recordId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: { 通知是否送达: summary } }),
      },
    );
  } catch (e) {
    console.warn(
      `[inquiry] Bitable delivery update error: ${(e as Error).message || "unknown"}`,
    );
  }
}

async function sendFeishu(
  text: string,
  prefetchedToken?: string | null,
): Promise<boolean> {
  const chatId = process.env.FEISHU_INQUIRY_CHAT_ID;
  if (!chatId) return false;
  // Reuse the token already fetched for the 落库 step when available, so we only
  // hit the auth endpoint once per request.
  const token =
    prefetchedToken !== undefined ? prefetchedToken : await feishuToken();
  if (!token) return false;
  try {
    const res = await fetch(
      `${FEISHU_BASE}/open-apis/im/v1/messages?receive_id_type=chat_id`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receive_id: chatId,
          msg_type: "text",
          content: JSON.stringify({ text }),
        }),
      },
    );
    const data = (await res.json()) as { code?: number };
    return data.code === 0;
  } catch {
    return false;
  }
}

// Direct-message push (Lu 2026-12-07): besides the group alert, the SAME alert
// text is pushed as a 1:1 Feishu DM to every open_id listed in
// FEISHU_INQUIRY_DM_OPEN_IDS (comma/space separated). Lu asked for this so a new
// lead reaches him personally even when the group is muted or buried.
//
// IMPORTANT — open_id is scoped PER FEISHU APP: an open_id taken from another
// app (e.g. the Zylos ops bot) will NOT resolve here. The ids for this env var
// must be read with THIS app's credentials, e.g. via
//   GET /open-apis/im/v1/chats/{chat_id}/members?member_id_type=open_id
// on a group this app belongs to.
//
// Best-effort and fully independent of the group paths: a DM failure never
// affects capture or the visitor's response, it only shows up as a smaller
// dm "sent/total" count in the response and in the 台账 delivery cell.
async function sendFeishuDMs(
  text: string,
  prefetchedToken?: string | null,
): Promise<{ sent: number; total: number }> {
  const ids = (process.env.FEISHU_INQUIRY_DM_OPEN_IDS || "")
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter((x) => x.startsWith("ou_"));
  if (ids.length === 0) return { sent: 0, total: 0 };
  const token =
    prefetchedToken !== undefined ? prefetchedToken : await feishuToken();
  if (!token) return { sent: 0, total: ids.length };
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await fetch(
          `${FEISHU_BASE}/open-apis/im/v1/messages?receive_id_type=open_id`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              receive_id: id,
              msg_type: "text",
              content: JSON.stringify({ text }),
            }),
          },
        );
        const data = (await res.json()) as { code?: number; msg?: string };
        if (data.code !== 0) {
          console.warn(
            `[inquiry] Feishu DM failed for ${id}: code=${data.code} msg=${data.msg || ""}`,
          );
        }
        return data.code === 0;
      } catch {
        return false;
      }
    }),
  );
  return { sent: results.filter(Boolean).length, total: ids.length };
}

// Zero-config Feishu capture via a group custom-bot incoming webhook. This is
// the simplest robust channel: it needs ONE env var (FEISHU_INQUIRY_WEBHOOK, the
// full webhook URL from the Feishu group bot) and NO app id/secret, so it keeps
// working even if the app-token path above is unconfigured. We try BOTH Feishu
// paths — the lead is captured if either (or email) accepts it.
async function sendFeishuWebhook(text: string): Promise<boolean> {
  const url = process.env.FEISHU_INQUIRY_WEBHOOK;
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ msg_type: "text", content: { text } }),
    });
    // Custom-bot returns {"code":0,...} or legacy {"StatusCode":0,...} on success.
    const data = (await res.json()) as { code?: number; StatusCode?: number };
    return data.code === 0 || data.StatusCode === 0;
  } catch {
    return false;
  }
}

function escHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let smtpTransport: ReturnType<typeof nodemailer.createTransport> | null = null;
function transport() {
  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return smtpTransport;
}

// Best-effort email backup via SMTP. Never fails the request — Feishu is the
// guaranteed channel. Logs the outcome (accepted/rejected + SMTP response) so
// delivery is diagnosable from the Vercel log.
async function sendEmail(b: InquiryBody, id: string): Promise<boolean> {
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn("[inquiry] email skipped: SMTP_USER/SMTP_PASS not set");
    return false;
  }
  const flagged = complianceHit(b.country, b.region);
  const phoneOnly = !b.email && !!b.phone;
  const rows: [string, string][] = [
    ["询盘ID / Inquiry ID", id],
    ["姓名 / Name", b.name || ""],
    ["邮箱 / Email", b.email || ""],
    ["电话 / Phone", fmtPhone(b)],
    ["公司 / Company", b.company || ""],
    ["国家 / Country", b.country || ""],
    ["地区 / Region", b.region || ""],
    ["邮编 / Postal code", b.postal_code || ""],
    ["展示销售 / Shown sales", b.shown_sales || ""],
    [
      "来源页 / Page",
      `${b.page || ""}${b.locale ? ` (${b.locale})` : ""}${
        b.source ? ` [${b.source}]` : ""
      }`.trim(),
    ],
    ["留言 / Message", (b.message || "").trim()],
  ];
  if (flagged)
    rows.unshift(["⚠️ 合规核查", "先报鲁总 (compliance review — notify Lu first)"]);
  if (phoneOnly) rows.unshift(["联系方式", "仅电话·无邮箱 (phone only, no email)"]);

  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html =
    `<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">` +
    rows
      .map(
        ([k, v]) =>
          `<tr><td style="border:1px solid #ddd;background:#f6f6f6;white-space:nowrap"><b>${escHtml(k)}</b></td>` +
          `<td style="border:1px solid #ddd;white-space:pre-wrap">${escHtml(v)}</td></tr>`,
      )
      .join("") +
    `</table>`;
  const who = b.name || b.email || b.phone || "";
  const subject = `[官网询盘] ${flagged ? "⚠️合规 " : ""}${who}${
    b.country ? ` · ${b.country}` : ""
  } · ${id}`.replace(/[\r\n]+/g, " ");

  try {
    const info = await transport().sendMail({
      from: { name: "JIUDING Website", address: SMTP_USER },
      to: INQUIRY_EMAIL_TO,
      // Reply goes straight to the visitor when they left an email.
      ...(b.email ? { replyTo: b.email } : {}),
      subject,
      text,
      html,
    });
    console.log(
      `[inquiry] SMTP sent: accepted=${JSON.stringify(info.accepted)} rejected=${JSON.stringify(
        info.rejected,
      )} response=${String(info.response || "").slice(0, 200)}`,
    );
    return (info.accepted || []).length > 0;
  } catch (e) {
    console.warn(
      `[inquiry] SMTP send failed: ${(e as Error).message || "unknown"}`,
    );
    return false;
  }
}

// Inquiry ID for tracking/handoff: INQ-YYYYMMDD-HHmmss-XX (UTC, XX = random
// base36 pair so two submissions in the same second stay distinct).
function makeInquiryId(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const rnd = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0");
  return `INQ-${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}-${rnd}`;
}

function fmtAlert(b: InquiryBody, iso: string, id: string): string {
  const phoneOnly = !b.email && !!b.phone;
  const phoneLine = fmtPhone(b);
  // Country / region line, flagged when it hits the compliance watch-list.
  const flagged = complianceHit(b.country, b.region);
  const countryLine =
    b.country || b.region
      ? `${flagged ? "⚠️合规核查·先报鲁总 " : ""}国家: ${b.country || "未填"}${
          b.region ? ` / ${b.region}` : ""
        }`
      : null;
  const lines = [
    "📨 官网新询盘 / New website inquiry",
    `询盘ID: ${id}`,
    phoneOnly ? "【仅电话·无邮箱】" : null,
    `时间: ${iso}`,
    b.name ? `姓名: ${b.name}` : null,
    countryLine,
    b.email ? `邮箱: ${b.email}` : null,
    phoneLine ? `电话: ${phoneLine}` : null,
    `邮编: ${b.postal_code || "未填"}`,
    b.company ? `公司: ${b.company}` : null,
    b.page ? `来源页: ${b.page}${b.locale ? ` (${b.locale})` : ""}` : null,
    b.source ? `入口: ${b.source}` : null,
    b.shown_sales ? `展示销售: ${b.shown_sales}` : null,
    b.attachments && b.attachments.length
      ? `附件: ${b.attachments.length} 个（走邮件通道）`
      : null,
    "———",
    "留言:",
    (b.message || "(无留言)").trim(),
    "———",
    flagged
      ? "待办: ⚠️ 命中合规观察区——@销售助理 先报鲁楠核查、暂不报价;请登记,24小时内无人认领日报标「待跟进」。"
      : "待办: @销售助理 请登记并通知鲁楠;24小时内无人认领,日报标「待跟进」。",
  ].filter(Boolean);
  return lines.join("\n");
}

export async function POST(request: Request) {
  let b: InquiryBody;
  try {
    b = (await request.json()) as InquiryBody;
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot: silently accept (don't tip off bots) but do nothing.
  if (b._gotcha) return Response.json({ ok: true });

  // Reject empty/spam: need at least one contact channel.
  if (!b.email && !b.phone) {
    return Response.json({ ok: false, error: "no_contact" }, { status: 422 });
  }

  // 展示销售: the salesperson this visitor saw (per-visitor rotation). Prefer the
  // form-submitted value; fall back to the jd_sales cookie on the request. Pinned
  // onto `b` so every downstream builder (Feishu card, email) sees it uniformly.
  b.shown_sales = shownSales(b, request);

  const now = new Date();
  const iso = now.toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const inquiryId = makeInquiryId(now);

  // ── 落库先行 (persist-FIRST) ──────────────────────────────────────────────
  // Before any notification, write the FULL inquiry to the Feishu Bitable 台账.
  // We reuse ONE tenant_access_token for both the Bitable write and the IM push
  // so we authenticate once. If the token or the Base is unavailable the create
  // returns null and we proceed — the lead still goes out via notifications, and
  // `bitable:false` in the response makes the gap visible.
  const token = await feishuToken();
  let bitableRecordId: string | null = null;
  if (token) {
    bitableRecordId = await bitableCreate(
      token,
      bitableFields(b, iso, inquiryId),
    );
  } else {
    console.warn(
      "[inquiry] Bitable 落库 skipped: no tenant_access_token (FEISHU_APP_ID/SECRET missing or auth failed)",
    );
  }
  const bitableOk = bitableRecordId !== null;

  // Feishu IM is the real-time alert; email is best-effort. Run every channel in
  // parallel so no single slow/broken one delays the visitor's response. Two
  // Feishu paths for resilience: the app-token IM push AND a zero-config group
  // custom-bot webhook — whichever is configured notifies the team. On top of the
  // group alert, 1:1 DMs go to FEISHU_INQUIRY_DM_OPEN_IDS (Lu, 2026-12-07).
  const alert = fmtAlert(b, iso, inquiryId);
  const [feishuOk, webhookOk, emailOk, dm] = await Promise.all([
    sendFeishu(alert, token),
    sendFeishuWebhook(alert),
    sendEmail(b, inquiryId),
    sendFeishuDMs(alert, token),
  ]);

  // Write the delivery outcome back to the 台账 record (best-effort; never gates
  // the response). Mirrors the ⚠️合规 flag so the台账 row is self-explanatory.
  if (bitableRecordId && token) {
    const flagged = complianceHit(b.country, b.region);
    const summary =
      `${flagged ? "⚠️合规核查 " : ""}` +
      `飞书${feishuOk || webhookOk ? "✓" : "✗"} / 邮件${emailOk ? "✓" : "✗"}` +
      (dm.total > 0 ? ` / 私信${dm.sent}/${dm.total}` : "");
    await bitableUpdateDelivery(token, bitableRecordId, summary);
  }

  // The lead is "captured" if it was persisted to the 台账 OR any notification
  // channel accepted it (group push, webhook, email, or a 1:1 DM). If EVERYTHING fails we tell the visitor so they can
  // email directly.
  const ok = bitableOk || feishuOk || webhookOk || emailOk || dm.sent > 0;
  return Response.json(
    {
      ok,
      id: inquiryId,
      phoneOnly: !b.email && !!b.phone,
      channels: {
        bitable: bitableOk,
        feishu: feishuOk,
        webhook: webhookOk,
        email: emailOk,
        dm: dm.total > 0 ? `${dm.sent}/${dm.total}` : "off",
      },
    },
    { status: ok ? 200 : 502 },
  );
}
