// Browser helper for the main inquiry POST, shared by the contact, quick and
// collaborate forms:
//   - a timeout (F1-P1-05): a hung request no longer leaves the form in
//     "sending" forever; the visitor gets a localized "try again" message;
//   - the submit key + attempt number (F1-P1-06): a retry reuses the key, so
//     the server answers with the inquiry it already created.

import { INQUIRY_TIMEOUT_MS } from "./inquiry-limits";
import type { SubmitSession } from "./inquiry-dedup";

export type InquiryReply = {
  ok?: boolean;
  message?: string;
  id?: string;
  phoneOnly?: boolean;
  uploadToken?: string;
  // false when the server filed the submission as 运输物流 (not a lead): the
  // form still shows success, but fires no inquiry / ad-conversion events.
  track?: boolean;
};

export async function postInquiry(
  endpoint: string,
  payload: Record<string, unknown>,
  session: SubmitSession,
): Promise<{ status: number; json: InquiryReply; timedOut: boolean }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), INQUIRY_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        submit_key: session.key,
        submit_attempt: String(session.attempt),
      }),
      signal: ctrl.signal,
    });
    let json: InquiryReply = {};
    try {
      json = (await res.json()) as InquiryReply;
    } catch (e) {
      if (ctrl.signal.aborted) throw e; // timed out while reading the body
    }
    return { status: res.status, json: res.ok ? json : { ...json, ok: false }, timedOut: false };
  } catch {
    return { status: 0, json: {}, timedOut: ctrl.signal.aborted };
  } finally {
    clearTimeout(timer);
  }
}
