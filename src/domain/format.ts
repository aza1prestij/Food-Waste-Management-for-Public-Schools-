// Display formatting only. No I/O. null renders as "—" (ARCHITECTURE.md §6.2).

const DASH = "—";
const nf = (digits: number) =>
  new Intl.NumberFormat("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const fmtNumber = (n: number | null | undefined, digits = 1): string =>
  n === null || n === undefined || !Number.isFinite(n) ? DASH : nf(digits).format(n);

export const fmtInt = (n: number | null | undefined): string => fmtNumber(n, 0);

/** grams → "9.7" (kg, 1 d.p.) */
export const fmtKgFromG = (g: number | null | undefined, digits = 1): string =>
  g === null || g === undefined ? DASH : fmtNumber(g / 1000, digits);

/** sen → "RM 264.30" */
export const fmtRm = (s: number | null | undefined, digits = 2): string =>
  s === null || s === undefined ? DASH : `RM ${nf(digits).format(s / 100)}`;

/** ratio 0–1 → "38.7%" */
export const fmtPct = (r: number | null | undefined, digits = 1): string =>
  r === null || r === undefined || !Number.isFinite(r) ? DASH : `${nf(digits).format(r * 100)}%`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const parts = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear(), dow: d.getUTCDay() };
};

/** "Thu 3 Dec 2026" */
export const fmtDate = (iso: string): string => {
  const p = parts(iso);
  return `${WEEKDAYS[p.dow]} ${p.day} ${MONTHS[p.month]} ${p.year}`;
};

/** "Thu, 3 Dec" */
export const fmtDateShort = (iso: string): string => {
  const p = parts(iso);
  return `${WEEKDAYS[p.dow]}, ${p.day} ${MONTHS[p.month]}`;
};

/** "Thursday, 3 Dec" */
export const fmtDateLong = (iso: string): string => {
  const p = parts(iso);
  return `${WEEKDAYS_LONG[p.dow]}, ${p.day} ${MONTHS[p.month]}`;
};

export const weekdayShort = (iso: string): string => WEEKDAYS[parts(iso).dow] ?? "";
export const dayOfMonth = (iso: string): number => parts(iso).day;
