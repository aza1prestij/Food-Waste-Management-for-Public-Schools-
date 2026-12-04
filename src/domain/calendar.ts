// Operating days. Weekends differ by state; public and school holidays are not modelled,
// so "expected days" is an upper bound (see docs/DECISIONS.md).

/** States whose weekend is Friday–Saturday. */
const FRI_SAT_WEEKEND = ["Kedah", "Kelantan", "Terengganu"];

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

/** School weekdays between two dates, inclusive. */
export const operatingDays = (from: string, to: string, state: string): string[] =>
  dateRange(from, to).filter((d) => isWeekday(d, state));

export const addDays = (isoDate: string, n: number): string => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
