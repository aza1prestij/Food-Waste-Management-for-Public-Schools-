// A day's audit as the engine sees it, plus period roll-ups (ARCHITECTURE.md §6.2 aggregate).
import { DEFAULT_CONSTANTS, GRAMS_PROMPT_MULTIPLE, SOFT_WARN_KG_PER_STREAM, type Constants } from "./constants";
import { annualiseSen, avoidableValueLostSen, foodValueLostSen } from "./economics";
import { co2eTonnes, co2eTonnesPerYear, methaneAvoidedM3, methanePotentialM3 } from "./methane";
import { annualisePerStudentKg, diversionRate, inputLossRatio, perCapitaG, perPortionG } from "./metrics";
import { ratio, sen, type Sen } from "./units";

export const PATHWAYS = ["landfill", "aerobic_compost", "bsfl", "other"] as const;
export type Pathway = (typeof PATHWAYS)[number];

/** Pathways that count as diverted from landfill (avoided CH₄, diversion rate). */
export const isDiverted = (p: Pathway): boolean => p === "aerobic_compost" || p === "bsfl";

export interface AuditRecord {
  auditDate: string; // YYYY-MM-DD
  preG: number;
  postG: number;
  postStapleG: number | null;
  postVegG: number | null;
  postProteinG: number | null;
  postOtherG: number | null;
  /** Avoidable part of preG + postG; null when it was not separated that day. */
  avoidableG: number | null;
  inputG: number | null;
  pathway: Pathway;
  /** Snapshots in force that day (ARCHITECTURE.md §7.3). */
  enrolment: number;
  portions: number;
}

export interface Composition {
  staple: number;
  veg: number;
  protein: number;
  other: number;
  daysWithSplit: number;
}

export interface Summary {
  operatingDays: number;
  totalG: number;
  preG: number;
  postG: number;
  landfilledG: number;
  divertedG: number;
  enrolmentDays: number;
  portionDays: number;
  kgPerDay: number | null;
  gPerStudentDay: number | null;
  gPerPortionDay: number | null;
  kgPerStudentYear: number | null;
  inputLoss: number | null;
  preShare: number | null;
  diversionRate: number | null;
  /** Shares 0–1 of the split plate waste, or null when no day had a split. */
  composition: Composition | null;
  /** Avoidable waste, from the days it was weighed separately only. */
  avoidableDays: number;
  avoidableG: number;
  /** Rest of the waste on those same days. */
  unavoidableG: number;
  avoidableGPerStudentDay: number | null;
  /** Avoidable share of all waste on those days. */
  avoidableShare: number | null;
  /** Avoidable days at the avoidable value per kg; other days at the average over all waste. */
  rmLossSen: Sen;
  rmLossAnnualisedSen: Sen | null;
  ch4M3: number;
  co2eT: number;
  co2eTPerYear: number | null;
  ch4AvoidedM3: number;
}

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
export const totalOf = (a: Pick<AuditRecord, "preG" | "postG">): number => a.preG + a.postG;

/**
 * Roll a set of operating days into one summary. Per-capita is Σ grams ÷ Σ enrolment-days,
 * never an average of daily averages, so it is the same for one school or a whole cohort.
 */
export function summarise(audits: readonly AuditRecord[], c: Constants = DEFAULT_CONSTANTS): Summary {
  const days = audits.length;
  const totalG = sum(audits.map(totalOf));
  const preG = sum(audits.map((a) => a.preG));
  const postG = sum(audits.map((a) => a.postG));
  const landfilledG = sum(audits.filter((a) => a.pathway === "landfill").map(totalOf));
  const divertedG = sum(audits.filter((a) => isDiverted(a.pathway)).map(totalOf));
  const enrolmentDays = sum(audits.map((a) => a.enrolment));
  const portionDays = sum(audits.map((a) => a.portions));

  const withInput = audits.filter((a) => a.inputG !== null && a.inputG > 0);
  const inputLoss = withInput.length
    ? inputLossRatio(sum(withInput.map(totalOf)), sum(withInput.map((a) => a.inputG ?? 0)))
    : null;

  const split = audits.filter(
    (a) => (a.postStapleG ?? 0) + (a.postVegG ?? 0) + (a.postProteinG ?? 0) + (a.postOtherG ?? 0) > 0,
  );
  let composition: Composition | null = null;
  if (split.length) {
    const s = sum(split.map((a) => a.postStapleG ?? 0));
    const v = sum(split.map((a) => a.postVegG ?? 0));
    const p = sum(split.map((a) => a.postProteinG ?? 0));
    const o = sum(split.map((a) => a.postOtherG ?? 0));
    const all = s + v + p + o;
    composition = { staple: s / all, veg: v / all, protein: p / all, other: o / all, daysWithSplit: split.length };
  }

  const withAvoidable = audits.filter((a) => a.avoidableG !== null);
  const avoidableG = sum(withAvoidable.map((a) => a.avoidableG ?? 0));
  const sortedTotalG = sum(withAvoidable.map(totalOf));
  const unsortedG = totalG - sortedTotalG;
  const valueOf = (avoidable: number, unsorted: number): Sen =>
    sen(avoidableValueLostSen(avoidable, c) + foodValueLostSen(unsorted, c));

  const gPerStudentDay = perCapitaG(totalG, enrolmentDays);
  const ch4M3 = methanePotentialM3(landfilledG, c);
  const perDayG = ratio(totalG, days);

  return {
    operatingDays: days,
    totalG,
    preG,
    postG,
    landfilledG,
    divertedG,
    enrolmentDays,
    portionDays,
    kgPerDay: perDayG === null ? null : perDayG / 1000,
    gPerStudentDay,
    gPerPortionDay: perPortionG(totalG, portionDays),
    kgPerStudentYear: gPerStudentDay === null ? null : annualisePerStudentKg(gPerStudentDay, c),
    inputLoss,
    preShare: ratio(preG, totalG),
    diversionRate: diversionRate(divertedG, totalG),
    composition,
    avoidableDays: withAvoidable.length,
    avoidableG,
    unavoidableG: sortedTotalG - avoidableG,
    avoidableGPerStudentDay: perCapitaG(avoidableG, sum(withAvoidable.map((a) => a.enrolment))),
    avoidableShare: ratio(avoidableG, sortedTotalG),
    rmLossSen: valueOf(avoidableG, unsortedG),
    rmLossAnnualisedSen: perDayG === null ? null : annualiseSen(valueOf(avoidableG / days, unsortedG / days), c),
    ch4M3,
    co2eT: co2eTonnes(ch4M3, c),
    co2eTPerYear: days ? co2eTonnesPerYear(ch4M3 / days, c) : null,
    ch4AvoidedM3: methaneAvoidedM3(divertedG, c),
  };
}

/**
 * Avoidable waste from what staff actually weigh: everything in both bins, less the tubs of
 * peels, bones and shells. Same split as Kasavan et al. (2021): total = avoidable + unavoidable.
 * null when the tubs were not weighed that day.
 */
export const avoidableFromTubsG = (day: Pick<AuditRecord, "preG" | "postG">, tubsG: number | null): number | null =>
  tubsG === null ? null : totalOf(day) - tubsG;

export interface LogWarnings {
  preHigh: boolean;
  postHigh: boolean;
  /** "Did you mean grams?": g/student more than 10× the reference. */
  maybeGrams: boolean;
  gPerStudent: number | null;
}

/** Soft warnings shown before save (BRIEF.md §7.2). They never block a save. */
export function logWarnings(
  input: { preKg: number; postKg: number; enrolment: number },
  c: Constants = DEFAULT_CONSTANTS,
): LogWarnings {
  const g = perCapitaG((input.preKg + input.postKg) * 1000, input.enrolment);
  return {
    preHigh: input.preKg > SOFT_WARN_KG_PER_STREAM,
    postHigh: input.postKg > SOFT_WARN_KG_PER_STREAM,
    maybeGrams: g !== null && g > c.baselineGPerStudentDay * GRAMS_PROMPT_MULTIPLE,
    gPerStudent: g,
  };
}

export interface WeekPoint {
  weekStart: string;
  days: number;
  gPerStudentDay: number | null;
  preGPerStudentDay: number | null;
  postGPerStudentDay: number | null;
}

/** Group audits into ISO weeks (Monday start) for the dashboard trend. */
export function weeklyTrend(audits: readonly AuditRecord[]): WeekPoint[] {
  const byWeek = new Map<string, AuditRecord[]>();
  for (const a of audits) {
    const key = mondayOf(a.auditDate);
    const list = byWeek.get(key) ?? [];
    list.push(a);
    byWeek.set(key, list);
  }
  return [...byWeek.entries()]
    .sort(([x], [y]) => (x < y ? -1 : 1))
    .map(([weekStart, list]) => {
      const enrol = sum(list.map((a) => a.enrolment));
      return {
        weekStart,
        days: list.length,
        gPerStudentDay: perCapitaG(sum(list.map(totalOf)), enrol),
        preGPerStudentDay: perCapitaG(sum(list.map((a) => a.preG)), enrol),
        postGPerStudentDay: perCapitaG(sum(list.map((a) => a.postG)), enrol),
      };
    });
}

/** Monday of the week containing an ISO date (pure string/UTC arithmetic). */
export function mondayOf(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}
