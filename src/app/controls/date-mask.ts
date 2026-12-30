export const DEFAULT_STORAGE_MASK = 'yyyy-MM-ddTHH:mm:ss';
const token = /yyyy|MM|dd|HH|mm|ss/g;

export function formatDateMask(date: Date, mask: string, utc = false): string {
  const parts: Record<string, number> = {
    yyyy: utc ? date.getUTCFullYear() : date.getFullYear(),
    MM: (utc ? date.getUTCMonth() : date.getMonth()) + 1,
    dd: utc ? date.getUTCDate() : date.getDate(),
    HH: utc ? date.getUTCHours() : date.getHours(),
    mm: utc ? date.getUTCMinutes() : date.getMinutes(),
    ss: utc ? date.getUTCSeconds() : date.getSeconds(),
  };
  return mask.replace(token, (key) => String(parts[key]).padStart(key.length, '0'));
}

export function parseDateMask(
  text: string,
  mask: string,
  previous?: Date,
  withZone = false,
): Date | null {
  let offset = 0;
  if (withZone) {
    const suffix = /(Z|([+-])(\d{2}):(\d{2}))$/.exec(text);
    if (!suffix) return null;
    if (suffix[1] !== 'Z') {
      if (+suffix[3] > 23 || +suffix[4] > 59) return null;
      offset = (+suffix[3] * 60 + +suffix[4]) * (suffix[2] === '-' ? -1 : 1);
    }
    text = text.slice(0, -suffix[1].length);
  }
  if (text.length !== mask.length) return null;
  const parts: Record<string, number> = {
    HH: previous?.getHours() ?? 0,
    mm: previous?.getMinutes() ?? 0,
    ss: previous?.getSeconds() ?? 0,
  };
  for (const match of mask.matchAll(token)) {
    const key = match[0];
    const digits = text.slice(match.index, match.index + key.length);
    if (!/^\d+$/.test(digits)) return null;
    parts[key] = Number(digits);
  }
  const { yyyy, MM, dd, HH, mm, ss } = parts;
  if (!yyyy || !MM || !dd) return null;
  const date = new Date(0);
  if (withZone) {
    date.setUTCFullYear(yyyy, MM - 1, dd);
    date.setUTCHours(HH, mm, ss, 0);
  } else {
    date.setFullYear(yyyy, MM - 1, dd);
    date.setHours(HH, mm, ss, 0);
  }
  // Reject rollover (31 February, 25:00) and mismatched separators.
  if (formatDateMask(date, mask, withZone) !== text) return null;
  return new Date(date.getTime() - offset * 60000);
}

export function maskDigits(text: string, mask: string) {
  if ([...text].some((char) => !/\d/.test(char) && !mask.includes(char))) return text;
  const digits = text.replace(/\D/g, '');
  let result = '',
    index = 0;
  for (const char of mask) {
    if (index >= digits.length) break;
    result += /[yMdHms]/.test(char) ? digits[index++] : char;
  }
  return result + digits.slice(index);
}
