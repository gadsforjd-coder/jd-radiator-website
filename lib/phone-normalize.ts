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

export const MIN_PHONE_DIGITS = 6;

export function phoneDigitCount(raw: string | null | undefined): number {
  return (raw || "").replace(/\D/g, "").length;
}

// E.164 calling codes we recognise (every code in lib/dial-codes.ts + common
// extras; kept import-free so node --test can load this file directly).
// Used only to *label* the number's own code in the mismatch note; display does
// not depend on it.
const KNOWN_CODES = new Set<string>([
  "1", "7", "20", "27", "30", "31", "32", "33", "34", "36", "39", "40", "41",
  "43", "44", "45", "46", "47", "48", "49", "51", "52", "53", "54", "55", "56",
  "57", "58", "60", "61", "62", "63", "64", "65", "66", "81", "82", "84", "86",
  "90", "91", "92", "93", "94", "95", "98", "211", "212", "213", "216", "218",
  "220", "221", "222", "223", "224", "225", "226", "227", "228", "229", "230",
  "231", "232", "233", "234", "235", "236", "237", "238", "239", "240", "241",
  "242", "243", "244", "245", "248", "249", "250", "251", "252", "253", "254",
  "255", "256", "257", "258", "260", "261", "263", "264", "265", "266", "267",
  "268", "269", "291", "351", "352", "353", "354", "355", "356", "357", "358",
  "359", "370", "371", "372", "373", "374", "375", "376", "377", "378", "379",
  "380", "381", "382", "385", "386", "387", "389", "420", "421", "423", "501",
  "502", "503", "504", "505", "506", "507", "509", "591", "592", "593", "595",
  "597", "598", "670", "673", "674", "675", "676", "677", "678", "679", "680",
  "685", "686", "688", "691", "692", "850", "852", "853", "855", "856", "880",
  "886", "960", "961", "962", "963", "964", "965", "966", "967", "968", "970",
  "971", "972", "973", "974", "975", "976", "977", "992", "993", "994", "995",
  "996", "998",
]);

// Longest known code (1–3 digits) at the start of `digits`, or "".
function leadingCode(digits: string): string {
  for (const n of [3, 2, 1]) {
    const c = digits.slice(0, n);
    if (c.length === n && KNOWN_CODES.has(c)) return c;
  }
  return "";
}

// Fixed national number length (digits after the country code). A code typed
// without "+"/"00" is stripped ONLY when exactly this many digits remain, so a
// national number that happens to start with the code is never eaten (e.g.
// Kazakhstan mobiles are 10 digits starting 70x–77x under +7). Countries with
// variable-length numbers (Germany etc.) are not listed → never stripped.
const NATIONAL_LEN: Record<string, number> = {
  "7": 10,
  "86": 11,
  "976": 8,
  "998": 9,
  "996": 9,
  "992": 9,
  "375": 9,
  "380": 9,
};

// Remove the first `n` digits from `s` (and any separators right after them),
// keeping the rest of the visitor's spacing.
function dropLeadingDigits(s: string, n: number): string {
  let i = 0;
  let seen = 0;
  while (i < s.length && seen < n) {
    if (/\d/.test(s[i])) seen++;
    i++;
  }
  return s.slice(i).replace(/^[\s\-().]+/, "");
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
    if (!dc) return { display: phone, mismatch: false };
    // No "+"/"00" but the digits are "code + full national number"
    // ("8618612345678" with +86, "77012345678" with +7) → the code was typed
    // twice; drop it once. See NATIONAL_LEN.
    const digits = phone.replace(/\D/g, "");
    const natLen = NATIONAL_LEN[dc];
    if (natLen && digits.startsWith(dc) && digits.length - dc.length === natLen) {
      const tail = dropLeadingDigits(phone, dc.length);
      return { display: `+${dc} ${tail}`, mismatch: false };
    }
    return { display: `+${dc} ${phone}`, mismatch: false };
  }
  const rest = m[1].trim(); // e.g. "86 186 1234 5678" or "8618612345678"
  const restDigits = rest.replace(/\D/g, "");

  if (!dc || restDigits.startsWith(dc)) {
    // Same code as picked (or nothing picked): show it once.
    if (dc) {
      // Drop the duplicated code from the typed part, keeping its spacing.
      const tail = dropLeadingDigits(rest, dc.length);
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
