// Shared Feishu helpers for the inquiry routes (app/api/inquiry/route.ts and
// app/api/inquiry/files/route.ts). Server-only: reads app credentials from env.

// Feishu (China) by default; set FEISHU_IS_LARK=true for Lark (global).
export const FEISHU_BASE =
  process.env.FEISHU_IS_LARK === "true"
    ? "https://open.larksuite.com"
    : "https://open.feishu.cn";

// Per-call timeout for outbound requests (Feishu, 台账, FormSubmit, email):
// a hung upstream must not stall the whole submission. Each channel is already
// wrapped in try/catch, so a timeout just counts as that channel failing and
// the other channels still decide success (audit #6, 2026-12-16).
export const EXT_TIMEOUT_MS = 8_000;
// Attachment uploads to Feishu carry up to the file-size cap, so allow longer.
export const UPLOAD_TIMEOUT_MS = 20_000;
export function fetchT(
  input: string,
  init: RequestInit = {},
  ms: number = EXT_TIMEOUT_MS,
): Promise<Response> {
  return fetch(input, { ...init, signal: AbortSignal.timeout(ms) });
}

export async function feishuToken(): Promise<string | null> {
  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;
  if (!appId || !appSecret) return null;
  try {
    const res = await fetchT(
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

// open_ids (scoped to THIS Feishu app) that receive 1:1 inquiry DMs.
export function dmOpenIds(): string[] {
  return (process.env.FEISHU_INQUIRY_DM_OPEN_IDS || "")
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter((x) => x.startsWith("ou_"));
}

// Resolve the Base app_token / table_id from either env var name. Returns
// [appToken, tableId], each possibly undefined when unconfigured.
export function bitableEnv(): [string | undefined, string | undefined] {
  const appToken =
    process.env.FEISHU_BITABLE_APP_TOKEN ||
    process.env.FEISHU_INQUIRY_BITABLE_APP_TOKEN;
  const tableId =
    process.env.FEISHU_BITABLE_TABLE_ID ||
    process.env.FEISHU_INQUIRY_BITABLE_TABLE_ID;
  return [appToken, tableId];
}

// Upload limits live in lib/inquiry-limits.ts (one source for forms,
// validation, notification, 台账 and upload — audit B17).
export { MAX_FILE_BYTES, MAX_INQUIRY_FILES } from "./inquiry-limits";

// Signing key for the attachment upload credential (audit F1-P0-03, see
// lib/upload-token.ts). Deliberately NO default and no derivation from another
// secret: when INQUIRY_UPLOAD_SECRET is unset (or shorter than 16 chars) the
// routes keep the previous attachment binding (id + age + 台账 count) and log
// ONE warning per instance so the gap is visible.
let uploadSecretWarned = false;
export function uploadSecret(): string | null {
  const s = (process.env.INQUIRY_UPLOAD_SECRET || "").trim();
  if (s.length >= 16) return s;
  if (!uploadSecretWarned) {
    uploadSecretWarned = true;
    console.warn(
      "[inquiry] INQUIRY_UPLOAD_SECRET missing or too short — attachment upload credential DISABLED; using legacy id-based binding",
    );
  }
  return null;
}
