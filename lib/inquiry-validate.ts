// Server-side validation for /api/inquiry (X2, 2026-12-16). The browser form
// already validates, but the route is public: anything can POST to it. Rules:
//   - every text field is trimmed before emptiness checks (whitespace-only
//     email/phone counts as empty);
//   - a field of the wrong type (number, object, array…) → 400, never a 500;
//   - loose format checks for email / phone, plus length caps;
//   - all failures return a localized message the forms can show.
// Validation runs BEFORE the per-IP rate limit, so a rejected submission is
// never counted toward it.

import { MIN_PHONE_DIGITS, phoneDigitCount } from "./phone-normalize";
import { MAX_MESSAGE_CHARS, attachmentCountError } from "./inquiry-limits";

export type InquiryError =
  | "invalid_type"
  | "no_contact"
  | "invalid_email"
  | "invalid_phone"
  | "too_long"
  | "too_many_files"
  // Client-only: the main POST timed out (F1-P1-05). Never returned by the server.
  | "timeout";

const MSG: Record<InquiryError, Record<string, string>> = {
  invalid_type: {
    en: "The form data could not be read. Please refresh the page and try again, or email us directly:",
    zh: "表单数据无法识别，请刷新页面后重试，或直接发邮件给我们：",
    ru: "Не удалось прочитать данные формы. Обновите страницу и попробуйте снова или напишите нам напрямую:",
    es: "No se pudieron leer los datos del formulario. Actualice la página e inténtelo de nuevo, o escríbanos directamente:",
    mn: "Маягтын мэдээллийг уншиж чадсангүй. Хуудсаа шинэчлээд дахин оролдоно уу, эсвэл шууд имэйл бичнэ үү:",
  },
  no_contact: {
    en: "Please enter an email address or a phone number so we can reply.",
    zh: "请填写邮箱或电话，以便我们回复您。",
    ru: "Укажите адрес электронной почты или номер телефона, чтобы мы могли ответить.",
    es: "Indique un correo electrónico o un número de teléfono para que podamos responderle.",
    mn: "Бид хариу өгөхийн тулд имэйл хаяг эсвэл утасны дугаараа оруулна уу.",
  },
  invalid_email: {
    en: "Please check the email address — it does not look valid.",
    zh: "邮箱格式似乎不正确，请检查后再提交。",
    ru: "Проверьте адрес электронной почты — похоже, он указан неверно.",
    es: "Revise el correo electrónico: no parece válido.",
    mn: "Имэйл хаягаа шалгана уу — буруу бичигдсэн бололтой.",
  },
  invalid_phone: {
    en: "Please check the phone number — at least 6 digits; digits only (spaces, +, -, ( ) are fine).",
    zh: "电话号码格式不正确，请填写至少 6 位数字（可含空格、+、-、括号）。",
    ru: "Проверьте номер телефона — не менее 6 цифр; только цифры (допустимы пробелы, +, -, скобки).",
    es: "Revise el número de teléfono: al menos 6 dígitos; solo dígitos (se admiten espacios, +, - y paréntesis).",
    mn: "Утасны дугаараа шалгана уу — дор хаяж 6 оронтой, зөвхөн тоо (зай, +, -, хаалт зөвшөөрнө).",
  },
  too_long: {
    en: "One of the fields is too long. Please shorten it and try again.",
    zh: "有字段内容过长，请精简后再提交。",
    ru: "Одно из полей слишком длинное. Сократите текст и попробуйте снова.",
    es: "Uno de los campos es demasiado largo. Acórtelo e inténtelo de nuevo.",
    mn: "Нэг талбарын текст хэт урт байна. Богиносгоод дахин оролдоно уу.",
  },
  too_many_files: {
    en: "Too many attachments — up to 8 files per inquiry (5 images + 3 documents). Please remove some and try again.",
    zh: "附件过多：每次询盘最多 8 个文件（5 张图片 + 3 份文档），请删减后再提交。",
    ru: "Слишком много вложений: к одному запросу можно приложить не более 8 файлов (5 изображений и 3 документа). Уберите лишние и отправьте снова.",
    es: "Demasiados archivos adjuntos: se admiten hasta 8 por consulta (5 imágenes y 3 documentos). Quite algunos e inténtelo de nuevo.",
    mn: "Хавсралт хэт олон байна — нэг хүсэлтэд дээд тал нь 8 файл (5 зураг, 3 баримт бичиг) хавсаргана. Заримыг нь хасаад дахин илгээнэ үү.",
  },
  timeout: {
    en: "The server is taking too long to respond. Please try sending again — your inquiry will not be duplicated. Or email us directly:",
    zh: "服务器响应超时，请再次提交（不会重复登记），或直接发邮件给我们：",
    ru: "Сервер слишком долго не отвечает. Попробуйте отправить ещё раз — запрос не задвоится. Или напишите нам напрямую:",
    es: "El servidor está tardando demasiado en responder. Intente enviarla de nuevo; su consulta no se duplicará. O escríbanos directamente:",
    mn: "Сервер хариу өгөхгүй удаж байна. Дахин илгээж үзнэ үү — таны хүсэлт давхардахгүй. Эсвэл шууд имэйл бичнэ үү:",
  },
};

// Collaborate form partnership type (audit B16): its own field, mapped to the
// English label the sales team reads. Unknown values are dropped.
export const COLLAB_TYPES: Record<string, string> = {
  export: "Export / Bulk Order",
  oem: "OEM / ODM",
  distributor: "Regional Distribution",
  accessories: "Accessories / Equipment",
  other: "Other",
};

export function inquiryErrorMessage(err: InquiryError, locale?: unknown): string {
  const l = typeof locale === "string" ? locale : "";
  return MSG[err][l] || MSG[err].en;
}

// Visitor-entered fields: over the cap → reject (the visitor can fix it).
const USER_CAPS = {
  name: 100,
  email: 254,
  phone: 32,
  company: 200,
  country: 100,
  region: 100,
  postal_code: 32,
  message: MAX_MESSAGE_CHARS, // the visitor's own text only (B16)
} as const;
// Machine-filled metadata: over the cap → truncate silently (never lose a lead
// because of a long page URL).
const META_CAPS = {
  dial_code: 8,
  page: 500,
  locale: 8,
  source: 200,
  shown_sales: 60,
  _gotcha: 200,
  submit_key: 64, // F1-P1-06 retry idempotency (format checked by the route)
  submit_attempt: 4, // "1", "2", … — attempts > 1 trigger the 台账 dedup lookup
  collab_type: 20, // B16 partnership type key (see COLLAB_TYPES)
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const PHONE_RE = /^[\d\s+\-()]+$/;

export type CleanInquiry = {
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  region: string;
  postal_code: string;
  dial_code: string;
  message: string;
  page: string;
  locale: string;
  source: string;
  shown_sales: string;
  _gotcha: string;
  submit_key: string;
  submit_attempt: string;
  collab_type: string;
  attachments: string[];
};

export function validateInquiry(
  raw: unknown,
): { ok: true; value: CleanInquiry } | { ok: false; error: InquiryError; status: number } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "invalid_type", status: 400 };
  }
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [k, cap] of Object.entries({ ...USER_CAPS, ...META_CAPS })) {
    const v = r[k];
    if (v === undefined || v === null) {
      out[k] = "";
      continue;
    }
    if (typeof v !== "string") return { ok: false, error: "invalid_type", status: 400 };
    const s = v.trim();
    if (k in USER_CAPS) {
      if (s.length > cap) return { ok: false, error: "too_long", status: 400 };
      out[k] = s;
    } else {
      out[k] = s.slice(0, cap);
    }
  }

  const att = r.attachments;
  if (att === undefined || att === null) {
    out.attachments = [];
  } else if (!Array.isArray(att) || att.some((x) => typeof x !== "string")) {
    return { ok: false, error: "invalid_type", status: 400 };
  } else if (attachmentCountError(att.length)) {
    // B17: one limit (8) everywhere; more is an explicit error, never a
    // silent cut that would make the notification, 台账 and upload disagree.
    return { ok: false, error: "too_many_files", status: 400 };
  } else {
    out.attachments = (att as string[]).map((x) => x.trim().slice(0, 255));
  }
  if (!Object.prototype.hasOwnProperty.call(COLLAB_TYPES, String(out.collab_type))) out.collab_type = "";

  const v = out as CleanInquiry;
  // Honeypot is checked by the caller before contact rules, so bots still get
  // their silent "ok".
  if (v._gotcha) return { ok: true, value: v };

  if (!v.email && !v.phone) return { ok: false, error: "no_contact", status: 422 };
  if (v.email && !EMAIL_RE.test(v.email)) {
    return { ok: false, error: "invalid_email", status: 400 };
  }
  if (v.phone && (!PHONE_RE.test(v.phone) || phoneDigitCount(v.phone) < MIN_PHONE_DIGITS)) {
    return { ok: false, error: "invalid_phone", status: 400 };
  }
  return { ok: true, value: v };
}
