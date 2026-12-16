// Phone display normalization for inquiries (audit B07, Kathy 12-16).
// One function feeds all three outputs (台账 / Feishu card / email), so they
// always show the same string.
//
// Rules:
//   - visitor picked +86 and also typed "+86 186…" or "0086 186…" → keep ONE
//     country code: "+86 186…";
//   - the number carries its own international code that differs from the one
//     picked → the number's own code wins, and a note is appended so whoever
//     reads the 台账 knows the picker said something else;
//   - "00…" international prefix is shown as "+…";
//   - a phone needs at least MIN_PHONE_DIGITS digits (was: any 1 digit).

import { DIAL_CODES } from "./dial-codes";

export const MIN_PHONE_DIGITS = 6;

export function phoneDigitCount(raw: string | null | undefined): number {
  return (raw || "").replace(/\D/g, "").length;
}

// Every E.164 calling code we know about (dial-code picker list + common extras).
// Used only to *label* the number's own code in the mismatch note; display does
// not depend on it.
const KNOWN_CODES = new Set<string>([
  ...Object.values(DIAL_CODES),
  "1", "7", "20", "27", "30", "31", "32", "33", "34", "36", "39", "40", "41",
  "43", "44", "45", "46", "47", "48", "49", "52", "54", "55", "56", "57", "58",
  "60", "61", "62", "63", "64", "65", "66", "81", "82", "84", "86", "90", "91",
  "92", "93", "94", "95", "98", "212", "213", "216", "234", "351", "352", "353",
  "354", "355", "356", "357", "358", "359", "370", "371", "372", "373", "374",
  "375", "380", "381", "385", "386", "387", "389", "420", "421", "852", "853",
  "855", "856", "880", "886", "960", "961", "962", "963", "964", "965", "966",
  "967", "968", "971", "972", "973", "974", "975", "976", "977", "992", "993",
  "994", "995", "996", "998",
]);

// Longest known code (1–3 digits) at the start of `digits`, or "".
function leadingCode(digits: string): string {
  for (const n of [3, 2, 1]) {
    const c = digits.slice(0, n);
    if (c.length === n && KNOWN_CODES.has(c)) return c;
  }
  return "";
}

export type NormalizedPhone = {
  display: string; // what 台账 / 飞书 / 邮件 show
  mismatch: boolean; // number's own code ≠ picked code
};

export function normalizePhone(
  phoneRaw: string | null | undefined,
  dialRaw: string | null | undefined,
): NormalizedPhone {
  const phone = (phoneRaw || "").trim();
  if (!phone) return { display: "", mismatch: false };
  const dc = (dialRaw || "").replace(/\D/g, "");

  // Does the typed number carry its own international prefix ("+" or "00")?
  const m = phone.match(/^(?:\+|00)\s*(.*)$/);
  if (!m) {
    return { display: dc ? `+${dc} ${phone}` : phone, mismatch: false };
  }
  const rest = m[1].trim(); // e.g. "86 186 1234 5678" or "8618612345678"
  const restDigits = rest.replace(/\D/g, "");

  if (!dc || restDigits.startsWith(dc)) {
    // Same code as picked (or nothing picked): show it once.
    if (dc) {
      // Drop the duplicated code from the typed part, keeping its spacing.
      let i = 0;
      let seen = 0;
      while (i < rest.length && seen < dc.length) {
        if (/\d/.test(rest[i])) seen++;
        i++;
      }
      const tail = rest.slice(i).replace(/^[\s\-().]+/, "");
      return { display: tail ? `+${dc} ${tail}` : `+${dc}`, mismatch: false };
    }
    return { display: `+${rest}`, mismatch: false };
  }

  // Own code differs from the picked one → the number's own code wins.
  const own = leadingCode(restDigits);
  const ownLabel = own ? `号码自带 +${own}` : "号码自带其他区号";
  return {
    display: `+${rest}（注：所选区号 +${dc}，${ownLabel}，已按号码自带区号）`,
    mismatch: true,
  };
}
