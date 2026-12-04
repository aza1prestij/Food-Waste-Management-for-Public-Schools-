// Operating days. Weekends differ by state, and KPM school breaks are excluded. Public and
// festival holidays are not modelled yet, so "expected days" is still a slight upper bound.

/** States whose weekend is Friday–Saturday (KPM "Kumpulan A"). */
const FRI_SAT_WEEKEND = ["Kedah", "Kelantan", "Terengganu"];

type Range = readonly [from: string, to: string];

/**
 * KPM school breaks (Kalendar Akademik 2027, surat siaran KPM 2 Oct 2026), inclusive dates.
 * Kumpulan A = Kedah, Kelantan, Terengganu; Kumpulan B = all other states.
 * The 2026/27 year-end break is included so pre-pilot weeks are not counted as missed.
 */
export const SCHOOL_BREAKS: Readonly<Record<"A" | "B", readonly Range[]>> = {
  A: [
    ["2026-12-05", "2027-01-03"],
    ["2027-03-05", "2027-03-13"],
    ["2027-05-21", "2027-06-05"],
    ["2027-08-27", "2027-09-04"],
    ["2027-12-03", "2027-12-31"],
  ],
  B: [
    ["2026-12-05", "2027-01-03"],
    ["2027-03-06", "2027-03-14"],
    ["2027-05-22", "2027-06-06"],
    ["2027-08-28", "2027-09-05"],
    ["2027-12-04", "2027-12-31"],
  ],
};

export const kpmGroup = (state: string): "A" | "B" => (FRI_SAT_WEEKEND.includes(state) ? "A" : "B");

/** True if the date falls in a KPM school break for the state's group. */
export const isSchoolBreak = (isoDate: string, state: string): boolean =>
  SCHOOL_BREAKS[kpmGroup(state)].some(([from, to]) => isoDate >= from && isoDate <= to);

/** 0 = Sunday … 6 = Saturday. */
export function weekendDays(state: string): readonly number[] {
  return FRI_SAT_WEEKEND.includes(state) ? [5, 6] : [0, 6];
}

export function isWeekday(isoDate: string, state: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return !weekendDays(state).includes(day);
}

/** Every date from `from` to `to` inclusive, as YYYY-MM-DD. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  const d = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (d <= end) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** School days between two dates, inclusive: weekdays for the state, outside KPM breaks. */
export const operatingDays = (from: string, to: string, state: string): string[] =>
  dateRange(from, to).filter((d) => isWeekday(d, state) && !isSchoolBreak(d, state));

export const addDays = (isoDate: string, n: number): string => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
