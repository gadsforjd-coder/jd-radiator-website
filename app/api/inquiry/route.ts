// Server-side inquiry capture. The public contact form POSTs here (same-origin,
// so the browser gets a REAL response — unlike the old direct-to-FormSubmit
// no-cors call that always showed "success" even when delivery silently failed).
//
// This route GUARANTEES the lead is captured by pushing it to Feishu (real-time
// alert + permanent record) the instant it arrives, independent of email
// deliverability. Email via FormSubmit is kept as a best-effort second channel.
//
// Why this exists: on 2026-09-22 a real inquiry was lost because the form had
// been repointed to an un-activated FormSubmit inbox, so FormSubmit held every
// submission instead of forwarding it — and nothing was stored our side. Feishu
// capture makes lead loss impossible regardless of any email-side breakage.

import { after } from "next/server";
import {
  FEISHU_BASE,
  bitableEnv,
  MAX_INQUIRY_FILES,
  dmOpenIds,
  feishuToken,
  fetchT,
} from "@/lib/feishu-inquiry";
import {
  INQUIRY_RATE_MAX,
  allowHit,
  refundHit,
  clientIp,
  rateLimitMessage,
  retryAfterSec,
} from "@/lib/rate-limit";
import { inquiryErrorMessage, validateInquiry } from "@/lib/inquiry-validate";
import { normalizePhone } from "@/lib/phone-normalize";

// Worst case with every upstream timing out: token + 台账 create + parallel
// channels + 台账 update ≈ 4 × EXT_TIMEOUT_MS, then the after() 通道异常 alert
// (group push → webhook fallback, parallel with email) ≈ 2 more.
export const maxDuration = 60;

// Best-effort email second channel. Dual outward inboxes (Lu 2026-09-30):
// kevin@ is the primary recipient (7×24 monitored), lunan@ gets a CC so both
// see every inquiry. The Feishu path is the reliable one.
const FORMSUBMIT_INBOX = process.env.FORMSUBMIT_INBOX || "kevin@jdradiator.com";
const FORMSUBMIT_CC = process.env.FORMSUBMIT_CC || "lunan@jdradiator.com";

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
  attachments?: string[]; // filenames only (files follow via /api/inquiry/files → Feishu group)
  shown_sales?: string; // the salesperson this visitor saw (per-visitor rotation)
  _gotcha?: string; // honeypot: bots fill hidden fields; humans never do
};

// Per-visitor sales rotation: name by jd_sales cookie index (0|1|2). Mirrors the
// SALES order in app/[lang]/ContactWidget.tsx. Used ONLY as a server-side
// fallback when the form didn't submit `shown_sales` — the form value is primary.
const SALES_NAMES = ["Lu Nan", "Jason", "Steven"] as const;

// Read the shown salesperson: prefer the form-submitted value, else derive it
// from the jd_sales cookie on the request (set by middleware). "" when unknown.
function shownSales(b: InquiryBody, request: Request): string {
  const fromForm = (b.shown_sales || "").trim();
  if (fromForm) return fromForm;
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)jd_sales=([0-2])(?:;|$)/);
  return m ? SALES_NAMES[Number(m[1])] : "";
}

// Compose the displayed phone (台账 / 飞书 / 邮件 all use this one string).
// Dedupes a country code typed into the number as well as picked ("+86" picked
// + "0086 186…" typed → "+86 186…"); if the number's own code differs from the
// picked one, the number's own wins and a note is appended (audit B07).
function fmtPhone(b: InquiryBody): string {
  return normalizePhone(b.phone, b.dial_code).display;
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

type BitableFields = Record<string, string | number>;

function bitableFields(b: InquiryBody, iso: string, id: string): BitableFields {
  return {
    询盘ID: id,
    "时间(UTC)": iso,
    姓名: b.name || "",
    邮箱: b.email || "",
    电话: fmtPhone(b),
    目标国: b.country || "",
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
    // Declared attachment count: /api/inquiry/files only accepts exactly this
    // many uploads for this id (each index once, tracked in 已收附件).
    附件数: Math.min(
      Array.isArray(b.attachments) ? b.attachments.length : 0,
      MAX_INQUIRY_FILES,
    ),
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
    const res = await fetchT(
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
// 「通知是否送达」cell. Never affects the response; returns false (and logs) when
// the write did not succeed, which the caller treats as a 台账 failure (R1).
async function bitableUpdateDelivery(
  token: string,
  recordId: string,
  summary: string,
): Promise<boolean> {
  const [appToken, tableId] = bitableEnv();
  if (!appToken || !tableId) return false;
  try {
    const res = await fetchT(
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
    const data = (await res.json()) as { code?: number; msg?: string };
    if (data.code !== 0) {
      console.warn(
        `[inquiry] Bitable delivery update failed: code=${data.code} msg=${data.msg || ""}`,
      );
      return false;
    }
    return true;
  } catch (e) {
    console.warn(
      `[inquiry] Bitable delivery update error: ${(e as Error).message || "unknown"}`,
    );
    return false;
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
    const res = await fetchT(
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
  const ids = dmOpenIds();
  if (ids.length === 0) return { sent: 0, total: 0 };
  const token =
    prefetchedToken !== undefined ? prefetchedToken : await feishuToken();
  if (!token) return { sent: 0, total: ids.length };
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await fetchT(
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
    const res = await fetchT(url, {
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

// Best-effort email backup via FormSubmit's AJAX endpoint (server-side, so the
// response is readable — but we never let its failure fail the request, because
// Feishu is the guaranteed channel).
async function sendEmail(b: InquiryBody): Promise<boolean> {
  const phoneOnly = !b.email && !!b.phone;
  try {
    const res = await fetchT(
      `https://formsubmit.co/ajax/${encodeURIComponent(FORMSUBMIT_INBOX)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          // FormSubmit's AJAX endpoint rejects requests without a browser-like
          // Origin/Referer ("open this page through a web server"), so we spoof
          // the site's own origin from the server side.
          Origin: "https://jdradiator.com",
          Referer: "https://jdradiator.com/en/contact",
        },
        body: JSON.stringify({
          name: b.name || "",
          email: b.email || "",
          phone: fmtPhone(b),
          company: b.company || "",
          country: b.country || "",
          region: b.region || "",
          postal_code: b.postal_code || "",
          message: b.message || "",
          // Carry the same phone-only cue as the Feishu card, so a reader
          // working only from the email backup still sees it.
          contact_type: phoneOnly ? "仅电话·无邮箱 (phone only, no email)" : "",
          // 展示销售 (shown sales): which salesperson this visitor actually saw.
          shown_sales: b.shown_sales || "",
          // Which form produced the lead (e.g. "collaborate", "product_quick:…").
          source: b.source || "",
          _subject: `${
            isCollaborate(b)
              ? "官网合作伙伴询盘 / Partnership inquiry [collaborate]"
              : "官网询盘 / Website inquiry"
          } — ${
            b.name || b.email || b.phone || ""
          }`,
          _template: "table",
          _captcha: "false",
          _cc: FORMSUBMIT_CC,
        }),
      },
    );
    // Diagnostic logging only — behaviour is unchanged. FormSubmit has been
    // silently failing (whole site returned HTTP 521 on 2026-12-07), and the
    // old code swallowed both the status and the response body, so there was
    // nothing to debug with. Log status + a bounded slice of the raw body.
    const raw = await res.text();
    console.log(
      `[inquiry] FormSubmit response: status=${res.status} body=${raw.slice(0, 300)}`,
    );
    const data = JSON.parse(raw) as { success?: string };
    return data.success === "true";
  } catch (e) {
    console.warn(
      `[inquiry] FormSubmit request failed: ${(e as Error).message || "unknown"}`,
    );
    return false;
  }
}

// ── 通道异常告警 (R1) ─────────────────────────────────────────────────────
// When the submission still succeeds but a channel broke, send ONE separate
// alert per broken side so the team knows a lead may need manual handling:
//   台账 failed (create or 「通知是否送达」 write-back) → alert to the inquiry
//     Feishu group (same group as the normal notification: FEISHU_INQUIRY_CHAT_ID;
//     the group webhook only as fallback if the app push fails — never both;
//     if both fail, the alert email below is sent instead);
//   Feishu group notification failed → alert email via the same FormSubmit
//     channel to FORMSUBMIT_INBOX (kevin@) + CC FORMSUBMIT_CC (lunan@).
// Runs via after() so it never changes or delays the HTTP response; every call
// keeps the 8 s per-request timeout.
function fmtChannelAlert(
  b: InquiryBody,
  iso: string,
  id: string,
  failed: string[],
): string {
  return [
    "⚠️询盘通道异常",
    `询盘ID: ${id}`,
    `时间: ${iso}`,
    `客户: ${b.name || "(未填姓名)"}`,
    b.email ? `邮箱: ${b.email}` : null,
    fmtPhone(b) ? `电话: ${fmtPhone(b)}` : null,
    `失败通道: ${failed.join("、")}`,
    "询盘本身已收到（访客看到提交成功），请人工核对并补登/补通知。",
  ]
    .filter(Boolean)
    .join("\n");
}

async function sendAlertEmail(subject: string, text: string): Promise<boolean> {
  try {
    const res = await fetchT(
      `https://formsubmit.co/ajax/${encodeURIComponent(FORMSUBMIT_INBOX)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "https://jdradiator.com",
          Referer: "https://jdradiator.com/en/contact",
        },
        body: JSON.stringify({
          alert: text,
          _subject: subject,
          _template: "box",
          _captcha: "false",
          _cc: FORMSUBMIT_CC,
        }),
      },
    );
    const data = (await res.json()) as { success?: string };
    return data.success === "true";
  } catch (e) {
    console.warn(
      `[inquiry] alert email failed: ${(e as Error).message || "unknown"}`,
    );
    return false;
  }
}

async function sendChannelAlert(
  b: InquiryBody,
  iso: string,
  id: string,
  token: string | null,
  ledgerFailed: string | null,
  groupFailed: boolean,
): Promise<void> {
  const failed = [ledgerFailed, groupFailed ? "飞书群通知" : null].filter(
    (x): x is string => !!x,
  );
  const text = fmtChannelAlert(b, iso, id, failed);
  const jobs: Promise<unknown>[] = [];
  if (ledgerFailed) {
    jobs.push(
      (async () => {
        const ok =
          (await sendFeishu(text, token ?? undefined)) ||
          (await sendFeishuWebhook(text));
        if (ok) return;
        console.warn(`[inquiry] channel alert to group failed for ${id}`);
        // Group alert (app push + webhook) also failed → fall back to the alert
        // email so a lead with no 台账 row is never only in the logs. Skipped
        // when groupFailed: that email (below) already lists the 台账 failure.
        if (!groupFailed) {
          const mailed = await sendAlertEmail(
            `⚠️询盘通道异常 — ${id} — ${b.name || b.email || b.phone || ""}`,
            text,
          );
          if (!mailed) console.warn(`[inquiry] channel alert email (ledger fallback) failed for ${id}`);
        }
      })(),
    );
  }
  if (groupFailed) {
    jobs.push(
      sendAlertEmail(
        `⚠️询盘通道异常 — ${id} — ${b.name || b.email || b.phone || ""}`,
        text,
      ).then((ok) => {
        if (!ok) console.warn(`[inquiry] channel alert email failed for ${id}`);
      }),
    );
  }
  await Promise.all(jobs);
}

// Inquiry ID for tracking/handoff: INQ-YYYYMMDD-HHmmss-XX (UTC, XX = random
// base36 pair so two submissions in the same second stay distinct).
function makeInquiryId(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const rnd = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0");
  return `INQ-${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}-${rnd}`;
}

// Partner / collaboration recruitment leads (the /collaborate page form) carry
// source "collaborate". Flag them in the alert headline + email subject so the
// sales team can tell them apart from product inquiries at a glance (the 台账
// 来源页 cell already carries "[collaborate]" via `source`).
function isCollaborate(b: InquiryBody): boolean {
  return b.source === "collaborate";
}

function fmtAlert(b: InquiryBody, iso: string, id: string): string {
  const phoneOnly = !b.email && !!b.phone;
  const phoneLine = fmtPhone(b);
  const countryLine =
    b.country || b.region
      ? `目标国: ${b.country || "未填"}${
          b.region ? ` / ${b.region}` : ""
        }`
      : null;
  const lines = [
    isCollaborate(b)
      ? "🤝 官网合作伙伴询盘 / New partnership inquiry [collaborate]"
      : "📨 官网新询盘 / New website inquiry",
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
      ? `附件: ${b.attachments.length} 个（随后逐个发到九鼎ai工作群）: ${b.attachments
          .slice(0, 8)
          .map((n) => String(n).slice(0, 80))
          .join(", ")}`
      : null,
    "———",
    "留言:",
    (b.message || "(无留言)").trim(),
    "———",
    "待办: @销售助理 请登记并通知鲁楠;24小时内无人认领,日报标「待跟进」。",
  ].filter(Boolean);
  return lines.join("\n");
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Validate BEFORE the rate limit (X2): trimmed fields, type checks, loose
  // email/phone format and length caps. Any failure → localized 4xx (never a
  // 500) and is NOT counted toward the per-IP limit below.
  const locale =
    raw && typeof raw === "object" ? (raw as { locale?: unknown }).locale : undefined;
  const v = validateInquiry(raw);
  if (!v.ok) {
    return Response.json(
      { ok: false, error: v.error, message: inquiryErrorMessage(v.error, locale) },
      { status: v.status },
    );
  }
  const b: InquiryBody = v.value;

  // Honeypot: silently accept (don't tip off bots) but do nothing.
  if (b._gotcha) return Response.json({ ok: true });

  // Per-IP limit (audit #5): counted only once the submission is valid, so a
  // visitor fixing a validation error is never charged for the retry.
  const rlKey = `inq:${clientIp(request.headers)}`;
  if (!allowHit(rlKey, INQUIRY_RATE_MAX)) {
    return Response.json(
      { ok: false, error: "rate_limited", message: rateLimitMessage(b.locale) },
      { status: 429, headers: { "Retry-After": String(retryAfterSec(rlKey)) } },
    );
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
    sendEmail(b),
    sendFeishuDMs(alert, token),
  ]);

  // Write the delivery outcome back to the 台账 record. If the Feishu group
  // was NOT reached the value keeps the 「待发送」 prefix, so the patrol filter
  // 「包含 待发送」 still catches it (R1). A failed write counts as a 台账 failure.
  const groupOk = feishuOk || webhookOk;
  let updateOk = false;
  if (bitableRecordId && token) {
    const summary =
      (groupOk ? "" : "待发送 · ") +
      `飞书${groupOk ? "✓" : "✗"} / 邮件${emailOk ? "✓" : "✗"}` +
      (dm.total > 0 ? ` / 私信${dm.sent}/${dm.total}` : "");
    updateOk = await bitableUpdateDelivery(token, bitableRecordId, summary);
  }
  const ledgerFailed = !bitableOk
    ? "台账写入(新建记录失败)"
    : !updateOk
      ? "台账回写(通知是否送达)失败"
      : null;

  // The lead is "captured" if it was persisted to the 台账 OR any notification
  // channel accepted it (group push, webhook, email, or a 1:1 DM). If EVERYTHING fails we tell the visitor so they can
  // email directly.
  const ok = bitableOk || feishuOk || webhookOk || emailOk || dm.sent > 0;
  // Separate 通道异常 alert (R1): only for submissions still treated as
  // success, once per request, after the response is sent.
  if (ok && (ledgerFailed || !groupOk)) {
    after(() => sendChannelAlert(b, iso, inquiryId, token, ledgerFailed, !groupOk));
  }
  // Every channel failed (502): our outage, not the visitor's — don't count it.
  if (!ok) refundHit(rlKey);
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
