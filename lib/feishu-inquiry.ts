// Shared Feishu helpers for the inquiry routes (app/api/inquiry/route.ts and
// app/api/inquiry/files/route.ts). Server-only: reads app credentials from env.

// Feishu (China) by default; set FEISHU_IS_LARK=true for Lark (global).
export const FEISHU_BASE =
  process.env.FEISHU_IS_LARK === "true"
    ? "https://open.larksuite.com"
    : "https://open.feishu.cn";

export async function feishuToken(): Promise<string | null> {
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

// Upload limits for inquiry attachments. Vercel serverless functions reject
// request bodies over ~4.5 MB, and the form sends ONE file per request, so each
// file must stay under 4 MB (leaves headroom for multipart overhead). The form
// additionally caps the total at MAX_TOTAL_BYTES and the counts below.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_INQUIRY_FILES = 8; // 5 images + 3 documents
