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
  uploadSecret,
} from "@/lib/feishu-inquiry";
import {
  INQUIRY_RATE_MAX,
  allowHit,
  refundHit,
  clientIp,
  rateLimitMessage,
  retryAfterSec,
} from "@/lib/rate-limit";
import { COLLAB_TYPES, inquiryErrorMessage, validateInquiry } from "@/lib/inquiry-validate";
import { normalizePhone } from "@/lib/phone-normalize";
import { DedupStore, cleanSubmitKey, ledgerKeyTag } from "@/lib/inquiry-dedup";
import { signUploadToken, tokenExpiry } from "@/lib/upload-token";
import {
  classifyLogistics,
  logisticsLedgerNote,
  LOGISTICS_SUSPECT_NOTE,
  type LogisticsHit,
} from "@/lib/inquiry-logistics";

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
  submit_key?: string; // one per form fill, reused on retry (F1-P1-06)
  submit_attempt?: string; // "1" first try, "2"+ retries
  collab_type?: string; // collaborate form partnership type key (B16)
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

// Partnership type (collaborate form) as the sales team reads it; "" if none.
// Sent as its own field (B16) so it never eats into the visitor's 5000 chars.
function collabLabel(b: InquiryBody): string {
  if (!isCollaborate(b)) return "";
  return COLLAB_TYPES[b.collab_type || ""] || "Not specified";
}

// Error class for logs (B10): e.g. "TimeoutError", "SyntaxError" — never the
// upstream body, which could echo customer data.
function errClass(e: unknown): string {
  return (e as Error)?.name || "Error";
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
    // The submit key rides here as "k:<key>" (the 台账 has no column for it
    // and an unknown field would fail the create) so a retry landing on
    // another instance can find this row (F1-P1-06).
    来源页: `${b.page || ""}${b.locale ? ` (${b.locale})` : ""}${
      b.source ? ` [${b.source}]` : ""
    }${b.submit_key ? ` ${ledgerKeyTag(b.submit_key)}` : ""}`.trim(),
    // NOTE: 展示销售 is intentionally NOT written to the Bitable 台账 — adding an
    // unknown field to records/create would fail the whole 落库. It is surfaced
    // in the Feishu card + email instead (see fmtAlert / sendEmail).
    // Partnership type stays at the top of 留言 as before, but is added here
    // on the server, after the visitor's own text was length-checked (B16).
    留言: [collabLabel(b) ? `[Partnership type: ${collabLabel(b)}]` : "", (b.message || "").trim()]
      .filter(Boolean)
      .join("\n"),
    通知是否送达: "待发送",
    // Declared attachment count: /api/inquiry/files only accepts exactly this
    // many uploads for this id (each index once, tracked in 已收附件). Already
    // validated ≤ MAX_INQUIRY_FILES (B17), so this equals what the visitor sent.
    附件数: declaredFiles(b),
  };
}

function declaredFiles(b: InquiryBody): number {
  return Array.isArray(b.attachments) ? Math.min(b.attachments.length, MAX_INQUIRY_FILES) : 0;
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
    console.warn(`[inquiry] Bitable 落库 create error: ${errClass(e)}`);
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
    console.warn(`[inquiry] Bitable delivery update error: ${errClass(e)}`);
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
async function sendEmail(b: InquiryBody, id: string): Promise<boolean> {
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
          partnership_type: collabLabel(b),
          inquiry_id: id,
          // Subject carries only the inquiry id — no name / email / phone
          // (B10); the customer details stay in the body.
          _subject: `${
            isCollaborate(b)
              ? "官网合作伙伴询盘 / Partnership inquiry [collaborate]"
              : "官网询盘 / Website inquiry"
          } — ${id}`,
          _template: "table",
          _captcha: "false",
          _cc: FORMSUBMIT_CC,
        }),
      },
    );
    // Diagnostic logging (FormSubmit returned HTTP 521 on 2026-12-07): status,
    // outcome and inquiry id only — never the raw body, which may echo the
    // customer's data (B10).
    const data = (await res.json()) as { success?: string };
    const ok = data.success === "true";
    console.log(`[inquiry] FormSubmit ${id}: status=${res.status} success=${ok}`);
    return ok;
  } catch (e) {
    console.warn(`[inquiry] FormSubmit ${id} failed: ${errClass(e)}`);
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
    console.warn(`[inquiry] alert email failed: ${errClass(e)}`);
    return false;
  }
}

// Subject = inquiry id only (B10): no name / email / phone in mail subjects.
const alertSubject = (id: string) => `⚠️询盘通道异常 — ${id}`;

// Sends the 通道异常 alert(s). Returns the labels of alerts that reached NO
// one (every path failed) — the caller persists those for resend (R1).
async function sendChannelAlert(
  b: InquiryBody,
  iso: string,
  id: string,
  token: string | null,
  ledgerFailed: string | null,
  groupFailed: boolean,
): Promise<string[]> {
  const failed = [ledgerFailed, groupFailed ? "飞书群通知" : null].filter(
    (x): x is string => !!x,
  );
  const text = fmtChannelAlert(b, iso, id, failed);
  const undelivered: string[] = [];
  // The 台账-failure email fallback and the group-failure email are the same
  // message, so it is sent at most once.
  let mailed: Promise<boolean> | null = null;
  const mailOnce = () => (mailed ??= sendAlertEmail(alertSubject(id), text));
  const jobs: Promise<unknown>[] = [];
  if (ledgerFailed) {
    jobs.push(
      (async () => {
        const ok =
          (await sendFeishu(text, token ?? undefined)) ||
          (await sendFeishuWebhook(text));
        if (ok) return;
        console.warn(`[inquiry] channel alert to group failed for ${id}`);
        // Group alert (app push + webhook) also failed → the alert email, so a
        // lead with no 台账 row is never only in the logs.
        if (!(await mailOnce())) undelivered.push("台账异常告警");
      })(),
    );
  }
  if (groupFailed) {
    jobs.push(
      mailOnce().then((ok) => {
        if (!ok) {
          console.warn(`[inquiry] channel alert email failed for ${id}`);
          undelivered.push("飞书群异常告警邮件");
        }
      }),
    );
  }
  await Promise.all(jobs);
  return undelivered;
}

// ── 告警补发 (R1) ─────────────────────────────────────────────────────────
// An alert that reached no one is PERSISTED, not just logged. There is no KV
// or database on this Vercel plan, so the durable store is the 台账 itself,
// in the form the existing patrol already resends from — a 「通知是否送达」
// value containing 「待发送」:
//   1. the inquiry's row exists → rewrite its cell to
//      "待发送 · 告警未送达(…) · <channel summary>";
//   2. no row (台账 create failed) → create one now with the full lead and
//      that cell (补登), so the lead and the pending alert both land;
//   3. the 台账 is unreachable too → console.error with the fixed tag
//      [inquiry][ALERT_UNSENT] (id + failed labels, no personal data) — the
//      only remaining trace; searchable in the Vercel logs.
// Runs inside after() with the remaining time budget.
async function persistPendingAlert(
  b: InquiryBody,
  iso: string,
  id: string,
  token: string | null,
  recordId: string | null,
  summary: string,
  undelivered: string[],
  deadline: number,
): Promise<void> {
  const cell = `待发送 · 告警未送达(${undelivered.join("、")}) · ${summary.replace(/^待发送 · /, "")}`;
  const tag = `[inquiry][ALERT_UNSENT] ${id} failed=${undelivered.join(",")}`;
  if (Date.now() > deadline) {
    console.error(`${tag} — no time left to persist`);
    return;
  }
  const tk = token ?? (await feishuToken());
  if (!tk) {
    console.error(`${tag} — no Feishu token, not persisted`);
    return;
  }
  if (recordId) {
    if (await bitableUpdateDelivery(tk, recordId, cell)) return;
    console.error(`${tag} — 台账 cell update failed, not persisted`);
    return;
  }
  const created = await bitableCreate(tk, {
    ...bitableFields(b, iso, id),
    通知是否送达: `${cell} · 补登`,
  });
  if (!created) console.error(`${tag} — 台账 补登 failed, not persisted`);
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
    collabLabel(b) ? `合作类型: ${collabLabel(b)}` : null,
    b.shown_sales ? `展示销售: ${b.shown_sales}` : null,
    b.attachments && b.attachments.length
      ? `附件: ${b.attachments.length} 个（随后逐个发到九鼎ai工作群）: ${b.attachments
          .slice(0, MAX_INQUIRY_FILES)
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

// What a captured submission answers with. Kept per submit key so a retry
// gets the very same answer (F1-P1-06).
type Captured = {
  id: string;
  phoneOnly: boolean;
  files: number; // declared attachments (for the upload credential)
  ledger: 0 | 1; // a 台账 row exists
  channels: Record<string, boolean | string>;
};

// Per-instance layer of the dedup store (see lib/inquiry-dedup.ts).
const submitted = new DedupStore<Captured>(60 * 60_000);

// Cross-instance layer: a RETRY whose key is not in this instance's memory
// looks for a 台账 row carrying "k:<key>" in 来源页. Any lookup problem → null
// (create a new inquiry: a duplicate beats a lost lead).
async function findByKey(token: string, key: string): Promise<Captured | null> {
  const [appToken, tableId] = bitableEnv();
  if (!appToken || !tableId) return null;
  try {
    const res = await fetchT(
      `${FEISHU_BASE}/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/search?page_size=1`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          field_names: ["询盘ID", "附件数", "电话", "邮箱"],
          filter: {
            conjunction: "and",
            conditions: [{ field_name: "来源页", operator: "contains", value: [ledgerKeyTag(key)] }],
          },
        }),
      },
    );
    const data = (await res.json()) as {
      code?: number;
      data?: { items?: { fields: Record<string, unknown> }[] };
    };
    const f = data.code === 0 ? data.data?.items?.[0]?.fields : undefined;
    if (!f) return null;
    const txt = (v: unknown) =>
      Array.isArray(v) ? v.map((x) => (x as { text?: string }).text || "").join("") : String(v ?? "");
    const id = txt(f["询盘ID"]);
    if (!/^INQ-/.test(id)) return null;
    return {
      id,
      phoneOnly: !txt(f["邮箱"]) && !!txt(f["电话"]),
      files: Number(f["附件数"] ?? 0) || 0,
      ledger: 1,
      channels: { bitable: true, duplicate: true },
    };
  } catch (e) {
    console.warn(`[inquiry] dedup lookup error: ${errClass(e)}`);
    return null;
  }
}

// Upload credential for this inquiry's attachments (F1-P0-03); null when the
// signing key is not configured (legacy binding, warned once) or no files.
function uploadToken(c: Captured): string | null {
  if (c.files < 1) return null;
  const secret = uploadSecret();
  if (!secret) return null;
  const now = Date.now();
  return signUploadToken({ id: c.id, n: c.files, l: c.ledger, exp: tokenExpiry(now, now) }, secret);
}

// Capture once: 台账 first, then notifications. Returns null when nothing
// accepted the lead (the 502 details go to `failed`).
async function capture(
  b: InquiryBody,
  startedAt: number,
  failed: { channels?: Record<string, boolean | string> },
  logistics: LogisticsHit | null = null,
  suspect: LogisticsHit | null = null,
): Promise<Captured | null> {
  const now = new Date(startedAt);
  const iso = now.toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const inquiryId = makeInquiryId(now);

  // 运输物流 (珊 2026-12-30): 台账 row only, status 「无效·运输物流」 + the
  // matched word. No group push, no DM, no email, no 通道异常 alert. The value
  // never contains 「待发送」, so the resend patrol skips it. The visitor gets
  // the normal success reply either way (a failed 台账 write is only logged).
  if (logistics) {
    const note = logisticsLedgerNote(logistics);
    const tk = await feishuToken();
    const rec = tk
      ? await bitableCreate(tk, { ...bitableFields(b, iso, inquiryId), 通知是否送达: note })
      : null;
    console.log(`[inquiry] ${inquiryId} blocked: ${note}${rec ? "" : " (台账 write failed)"}`);
    return {
      id: inquiryId,
      phoneOnly: !b.email && !!b.phone,
      files: 0, // no upload credential: attachments would go to the group
      ledger: rec ? 1 : 0,
      channels: { bitable: rec !== null, blocked: "logistics" },
    };
  }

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

  // Write the delivery outcome back to the 台账 record. If the Feishu group
  // was NOT reached the value keeps the 「待发送」 prefix, so the patrol filter
  // 「包含 待发送」 still catches it (R1). A failed write counts as a 台账 failure.
  const groupOk = feishuOk || webhookOk;
  const summary =
    (groupOk ? "" : "待发送 · ") +
    `飞书${groupOk ? "✓" : "✗"} / 邮件${emailOk ? "✓" : "✗"}` +
    (dm.total > 0 ? ` / 私信${dm.sent}/${dm.total}` : "") +
    // Logistics-named sender WITH purchase intent: pushed as usual, flagged
    // for review (店小二 2026-12-30). Keeps any 「待发送」 prefix intact.
    (suspect
      ? ` · ${LOGISTICS_SUSPECT_NOTE}${groupOk ? "，已推送" : ""}（${suspect.field}「${suspect.term}」）`
      : "");
  if (suspect) console.log(`[inquiry] ${inquiryId} suspect logistics, pushed: ${suspect.field}「${suspect.term}」`);
  let updateOk = false;
  if (bitableRecordId && token) {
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
  const channels = {
    bitable: bitableOk,
    feishu: feishuOk,
    webhook: webhookOk,
    email: emailOk,
    dm: dm.total > 0 ? `${dm.sent}/${dm.total}` : "off",
  };
  if (!ok) {
    failed.channels = channels;
    return null;
  }
  // Separate 通道异常 alert (R1): only for submissions still treated as
  // success, once per request, after the response is sent. An alert that
  // reaches no one is persisted for resend (persistPendingAlert).
  if (ledgerFailed || !groupOk) {
    after(async () => {
      const undelivered = await sendChannelAlert(b, iso, inquiryId, token, ledgerFailed, !groupOk);
      if (undelivered.length) {
        await persistPendingAlert(
          b, iso, inquiryId, token, bitableRecordId, summary, undelivered,
          startedAt + ALERT_PERSIST_BUDGET_MS,
        );
      }
    });
  }
  return {
    id: inquiryId,
    phoneOnly: !b.email && !!b.phone,
    files: declaredFiles(b),
    ledger: bitableOk ? 1 : 0,
    channels,
  };
}

// Don't start the 告警补发 write after this point (maxDuration is 60 s).
const ALERT_PERSIST_BUDGET_MS = 50_000;

export async function POST(request: Request) {
  const startedAt = Date.now();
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

  // Retry idempotency (F1-P1-06): same submit key → same inquiry, no second
  // 台账 row or notification. Memory first (this instance, incl. an attempt
  // still running); a retry that misses it checks the 台账. No/invalid key →
  // plain capture (old clients keep working).
  const key = cleanSubmitKey(b.submit_key);
  b.submit_key = key;
  // 运输物流 filter (lib/inquiry-logistics.ts). Deterministic on the body, so a
  // retry of a blocked submission is blocked again.
  const verdict = classifyLogistics(b);
  const logistics = verdict?.action === "block" ? verdict.hit : null;
  const suspect = verdict?.action === "suspect" ? verdict.hit : null;
  const isRetry = Number(b.submit_attempt) > 1;
  const failed: { channels?: Record<string, boolean | string> } = {};
  let result: Captured | null;
  let dup = false;
  if (key) {
    const r = await submitted.run(key, async () => {
      if (isRetry) {
        const t = await feishuToken();
        const found = t ? await findByKey(t, key) : null;
        if (found) {
          dup = true;
          return found;
        }
      }
      return capture(b, startedAt, failed, logistics, suspect);
    });
    result = r.value;
    dup = dup || r.dup;
  } else {
    result = await capture(b, startedAt, failed, logistics, suspect);
  }

  // A duplicate or an all-channels failure (our outage) is not counted.
  if (!result || dup) refundHit(rlKey);
  if (dup) console.log(`[inquiry] duplicate submit → ${result?.id}`);
  if (!result) {
    return Response.json(
      { ok: false, channels: failed.channels ?? {} },
      { status: 502 },
    );
  }
  // Blocked: no upload credential (a retry may have found the row with its
  // declared attachment count) and no conversion tracking on the client, so
  // ad goals and the daily inquiry count only see real leads.
  const token = logistics ? null : uploadToken(result);
  return Response.json(
    {
      ok: true,
      id: result.id,
      phoneOnly: result.phoneOnly,
      channels: result.channels,
      ...(dup ? { duplicate: true } : {}),
      ...(logistics ? { track: false } : {}),
      ...(token ? { uploadToken: token } : {}),
    },
    { status: 200 },
  );
}
