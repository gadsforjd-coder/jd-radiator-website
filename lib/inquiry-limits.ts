// One set of inquiry limits shared by the forms, the validation, the Feishu
// notification, the 台账 and the attachment route (audit B17, 2026-12-16).
// Dependency-free so node:test can import it directly.

// Attachments per inquiry: 5 images + 3 documents = 8. Validation rejects more
// (explicit error), so the notification, the 台账 附件数 and the upload route
// all see the same count.
export const MAX_IMAGES = 5;
export const MAX_DOCS = 3;
export const MAX_INQUIRY_FILES = MAX_IMAGES + MAX_DOCS;

// Vercel serverless functions reject request bodies over ~4.5 MB and the form
// sends ONE file per request, so each file must stay under 4 MB (headroom for
// multipart overhead).
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

// Visitor's own message text (after trimming). The collaborate form's
// partnership type travels as its own field and does not count (audit B16).
export const MAX_MESSAGE_CHARS = 5000;

// Client wait for the main inquiry POST (audit F1-P1-05). The route may run
// up to maxDuration 60 s; wait a bit longer so a lead that was captured is not
// reported as failed. A retry after a timeout reuses the submit key, so the
// server answers with the same inquiry instead of creating a second one.
export const INQUIRY_TIMEOUT_MS = 65_000;

/** null when the declared attachment count is acceptable, else the error. */
export function attachmentCountError(n: number): "too_many_files" | null {
  return n > MAX_INQUIRY_FILES ? "too_many_files" : null;
}
