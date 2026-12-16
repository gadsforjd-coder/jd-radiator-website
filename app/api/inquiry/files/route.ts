// Inquiry attachments → Feishu. The contact form first POSTs the inquiry text to
// /api/inquiry (which returns an inquiry id), then POSTs each attached file here
// ONE FILE PER REQUEST (multipart), so every request stays under Vercel's ~4.5 MB
// serverless body limit.
//
// For each file we upload it to Feishu once (images → im/v1/images, everything
// else → im/v1/files), then post to the inquiry GROUP chat (as the website's
// Feishu app, which is a member) a short text line "询盘 <id> 附件 n/N: <filename>"
// followed by the image/file message. Group = FEISHU_INQUIRY_FILES_CHAT_ID, else
// FEISHU_INQUIRY_CHAT_ID. Owner 珊 12-09: attachments go to the group, not DMs.
//
// Replaces the old browser → FormSubmit attachment path, which never delivered.
// The group custom-bot webhook cannot carry files, hence the app identity. The
// Bitable 台账 has no attachment field, so nothing is written there.
//
// Failures here never affect the inquiry itself (already captured by
// /api/inquiry); the form ignores this route's result for its success state.

import {
  FEISHU_BASE,
  MAX_FILE_BYTES,
  MAX_INQUIRY_FILES,
  bitableEnv,
  feishuToken,
  fetchT,
  UPLOAD_TIMEOUT_MS,
} from "@/lib/feishu-inquiry";
import { FILES_RATE_MAX, allowHit, clientIp, retryAfterSec } from "@/lib/rate-limit";

// Worst case with every upstream timing out: token + 台账 search + image upload
// retried as file (2 × 20 s) + header (×2, retried) + file send + 台账 re-read +
// 已收附件 update ≈ 7 × 8 s + 40 s.
export const maxDuration = 120;

// Accept files only for inquiries created recently — the id encodes its UTC
// creation time, so a stale or forged id is rejected without any lookup.
const ID_MAX_AGE_MS = 10 * 60 * 1000; // uploads follow the inquiry within seconds
const ID_RE = /^INQ-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})-[0-9A-Z]{2}$/;

// Extension → Feishu im/v1/files file_type. Images are handled separately.
const DOC_TYPES: Record<string, string> = {
  pdf: "pdf",
  doc: "doc",
  docx: "doc",
  xls: "xls",
  xlsx: "xls",
};
// Formats Feishu im/v1/images accepts.
const IMAGE_EXTS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "tif",
  "tiff",
  "heic",
  "heif",
]);

function idTime(id: string): number | null {
  const m = id.match(ID_RE);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  return Date.UTC(y, mo - 1, d, h, mi, s);
}

function cleanName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || "file";
  // Strip control characters; keep it short for the Feishu message.
  // eslint-disable-next-line no-control-regex
  const s = base.replace(/[\u0000-\u001f\u007f]/g, "").trim() || "file";
  return s.length > 120 ? s.slice(0, 80) + "…" + s.slice(-30) : s;
}

function str(fd: FormData, k: string): string {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim().slice(0, 200) : "";
}

// Best-effort check that the id belongs to a real 台账 record. Fails OPEN (true)
// when the Bitable is unconfigured or the lookup itself errors, so a Bitable
// outage never blocks attachments; only a definite "no such record" rejects.
type InquiryRec = { recordId: string; declared: number; received: number[] };

// Look up the 台账 record for this id. FAIL-CLOSED: any lookup error → null
// (reject). Returns the declared attachment count (附件数) and the indexes
// already received (已收附件, "1,2,…").
async function inquiryRecord(
  token: string,
  id: string,
): Promise<InquiryRec | null> {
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
          field_names: ["询盘ID", "附件数", "已收附件"],
          filter: {
            conjunction: "and",
            conditions: [{ field_name: "询盘ID", operator: "is", value: [id] }],
          },
        }),
      },
    );
    const data = (await res.json()) as {
      code?: number;
      data?: {
        items?: { record_id: string; fields: Record<string, unknown> }[];
      };
    };
    const item = data.code === 0 ? data.data?.items?.[0] : undefined;
    if (!item) return null;
    const declared = Number(item.fields["附件数"] ?? 0) || 0;
    const raw = item.fields["已收附件"];
    const text = Array.isArray(raw)
      ? raw.map((x) => (x as { text?: string }).text || "").join("")
      : String(raw ?? "");
    const received = text
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    return { recordId: item.record_id, declared, received };
  } catch {
    return null;
  }
}

// Record index n in 已收附件 — called only AFTER the group send succeeded (X1),
// so a failed upload/send never leaves a mark that would reject the visitor's
// retry as a duplicate. Re-reads the record first so uploads of other indexes
// that landed meanwhile are kept. Returns false if the write fails (logged; the
// file is already in the group, so the upload still counts as delivered).
async function markReceived(
  token: string,
  id: string,
  rec: InquiryRec,
  index: number,
): Promise<boolean> {
  const [appToken, tableId] = bitableEnv();
  if (!appToken || !tableId) return false;
  const fresh = (await inquiryRecord(token, id)) ?? rec;
  const list = [...new Set([...fresh.received, index])]
    .sort((a, b) => a - b)
    .join(",");
  try {
    const res = await fetchT(
      `${FEISHU_BASE}/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/${rec.recordId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: { 已收附件: list } }),
      },
    );
    const data = (await res.json()) as { code?: number; msg?: string };
    if (data.code !== 0) {
      console.warn(
        `[inquiry/files] 已收附件 update failed for ${id} #${index}: code=${data.code} msg=${data.msg || ""}`,
      );
    }
    return data.code === 0;
  } catch (e) {
    console.warn(
      `[inquiry/files] 已收附件 update error for ${id} #${index}: ${(e as Error).message || "unknown"}`,
    );
    return false;
  }
}

// Upload once; returns the message type + content to send, or null on failure.
async function uploadToFeishu(
  token: string,
  file: File,
  name: string,
  ext: string,
): Promise<{ msg_type: "image" | "file"; content: string } | null> {
  const auth = { Authorization: `Bearer ${token}` };
  if (IMAGE_EXTS.has(ext)) {
    try {
      const fd = new FormData();
      fd.append("image_type", "message");
      fd.append("image", file, name);
      const res = await fetchT(`${FEISHU_BASE}/open-apis/im/v1/images`, {
        method: "POST",
        headers: auth,
        body: fd,
      }, UPLOAD_TIMEOUT_MS);
      const data = (await res.json()) as {
        code?: number;
        msg?: string;
        data?: { image_key?: string };
      };
      if (data.code === 0 && data.data?.image_key) {
        return {
          msg_type: "image",
          content: JSON.stringify({ image_key: data.data.image_key }),
        };
      }
      console.warn(
        `[inquiry/files] image upload failed: code=${data.code} msg=${data.msg || ""} — retrying as file`,
      );
    } catch (e) {
      console.warn(
        `[inquiry/files] image upload error: ${(e as Error).message || "unknown"} — retrying as file`,
      );
    }
    // Fall through: send an unsupported/odd image as a plain file instead.
  }
  try {
    const fd = new FormData();
    fd.append("file_type", DOC_TYPES[ext] || "stream");
    fd.append("file_name", name);
    fd.append("file", file, name);
    const res = await fetchT(`${FEISHU_BASE}/open-apis/im/v1/files`, {
      method: "POST",
      headers: auth,
      body: fd,
    }, UPLOAD_TIMEOUT_MS);
    const data = (await res.json()) as {
      code?: number;
      msg?: string;
      data?: { file_key?: string };
    };
    if (data.code === 0 && data.data?.file_key) {
      return {
        msg_type: "file",
        content: JSON.stringify({ file_key: data.data.file_key }),
      };
    }
    console.warn(
      `[inquiry/files] file upload failed: code=${data.code} msg=${data.msg || ""}`,
    );
    return null;
  } catch (e) {
    console.warn(
      `[inquiry/files] file upload error: ${(e as Error).message || "unknown"}`,
    );
    return null;
  }
}

function filesChatId(): string {
  return (
    process.env.FEISHU_INQUIRY_FILES_CHAT_ID ||
    process.env.FEISHU_INQUIRY_CHAT_ID ||
    ""
  ).trim();
}

async function sendToChat(
  token: string,
  chatId: string,
  msg_type: string,
  content: string,
): Promise<boolean> {
  try {
    const res = await fetchT(
      `${FEISHU_BASE}/open-apis/im/v1/messages?receive_id_type=chat_id`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ receive_id: chatId, msg_type, content }),
      },
    );
    const data = (await res.json()) as { code?: number; msg?: string };
    if (data.code !== 0) {
      console.warn(
        `[inquiry/files] group ${msg_type} failed for ${chatId}: code=${data.code} msg=${data.msg || ""}`,
      );
    }
    return data.code === 0;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot: silently accept (don't tip off bots) but do nothing — same as
  // the main inquiry route.
  if (str(fd, "_gotcha")) return Response.json({ ok: true });

  const id = str(fd, "id");
  const t = idTime(id);
  if (t === null || Date.now() - t > ID_MAX_AGE_MS || t - Date.now() > 60_000) {
    return Response.json({ ok: false, error: "bad_id" }, { status: 422 });
  }

  const index = Number(str(fd, "index"));
  const total = Number(str(fd, "total"));
  if (
    !Number.isInteger(index) ||
    !Number.isInteger(total) ||
    total < 1 ||
    total > MAX_INQUIRY_FILES ||
    index < 1 ||
    index > total
  ) {
    return Response.json({ ok: false, error: "bad_index" }, { status: 422 });
  }

  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ ok: false, error: "no_file" }, { status: 422 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json({ ok: false, error: "too_large" }, { status: 413 });
  }
  const name = cleanName(file.name);
  const ext = (name.split(".").pop() || "").toLowerCase();
  if (!IMAGE_EXTS.has(ext) && !(ext in DOC_TYPES)) {
    return Response.json({ ok: false, error: "bad_type" }, { status: 415 });
  }

  // Per-IP limit, separate bucket from the inquiry route (audit #5).
  const rlKey = `files:${clientIp(request.headers)}`;
  if (!allowHit(rlKey, FILES_RATE_MAX)) {
    return Response.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(retryAfterSec(rlKey)) } },
    );
  }

  const chatId = filesChatId();
  if (!chatId) {
    return Response.json({ ok: false, error: "chat_off" }, { status: 503 });
  }
  const token = await feishuToken();
  if (!token) {
    return Response.json({ ok: false, error: "no_token" }, { status: 502 });
  }
  // Per-inquiry cap: total must equal the count declared at submit time, and
  // each index is accepted once. Fail-closed on any 台账 error.
  const rec = await inquiryRecord(token, id);
  if (!rec) {
    return Response.json({ ok: false, error: "unknown_id" }, { status: 422 });
  }
  if (total !== rec.declared || rec.received.includes(index)) {
    return Response.json({ ok: false, error: "not_expected" }, { status: 409 });
  }

  const uploaded = await uploadToFeishu(token, file, name, ext);
  if (!uploaded) {
    // Nothing marked yet → the visitor's retry of this index is accepted.
    return Response.json(
      { ok: false, error: "upload_failed", group: false },
      { status: 502 },
    );
  }

  const who = [str(fd, "name"), str(fd, "email")].filter(Boolean).join(" ");
  const caption =
    `询盘 ${id} 附件 ${index}/${total}: ${name}` + (who ? `\n客户: ${who}` : "");

  // Header line (inquiry id + customer) first; retry once. If it still fails,
  // do NOT send the file — a drawing without its header would be an orphan in
  // the group. The form shows its usual "attachment not delivered" notice.
  const captionMsg = JSON.stringify({ text: caption });
  const captionOk =
    (await sendToChat(token, chatId, "text", captionMsg)) ||
    (await sendToChat(token, chatId, "text", captionMsg));
  if (!captionOk) {
    console.warn(`[inquiry/files] header send failed twice for ${id} #${index}; file not sent`);
    return Response.json(
      { ok: false, error: "header_failed", group: false },
      { status: 502 },
    );
  }

  const sent = await sendToChat(token, chatId, uploaded.msg_type, uploaded.content);
  // Mark 已收附件 only after Feishu confirmed the file message (X1).
  if (sent) await markReceived(token, id, rec, index);
  return Response.json(
    {
      ok: sent,
      id,
      file: name,
      kind: uploaded.msg_type,
      group: sent,
    },
    { status: sent ? 200 : 502 },
  );
}
