// KPI progress and the UNEP Food Waste Index (BRIEF.md §6, §10).
import { DEFAULT_CONSTANTS, type Constants } from "./constants";

/** Reduction achieved vs baseline: 1 − current ÷ baseline. Negative means waste went up. */
export const kpiProgress = (current: number, baseline: number): number | null =>
  baseline > 0 ? 1 - current / baseline : null;

/** FWI index: current ÷ baseline × 100 (baseline = 100). */
export const fwiIndex = (current: number, baseline: number): number | null =>
  baseline > 0 ? (current / baseline) * 100 : null;

/** Share of a target reached, clamped to 0–1 for progress bars. */
export const shareOfTarget = (reduction: number | null, target: number): number => {
  if (reduction === null || target <= 0) return 0;
  return Math.min(1, Math.max(0, reduction / target));
};

export interface BaselineChoice {
  gPerStudentDay: number;
  source: "own" | "reference";
}

/**
 * Cut in edible (avoidable) waste per student against the school's own baseline. There is no
 * reference fallback: null until the baseline period has enough days with edible waste separated.
 */
export function edibleReduction(
  current: number | null,
  own: { gPerStudentDay: number | null; days: number } | null,
  c: Constants = DEFAULT_CONSTANTS,
): number | null {
  if (current === null || !own || own.gPerStudentDay === null || own.days < c.ownBaselineMinDays) return null;
  return kpiProgress(current, own.gPerStudentDay);
}

/**
 * Which baseline to compare against: the school's own once it has enough audit days
 * in its baseline period, otherwise the Hulu Selangor reference (BRIEF.md §9).
 */
export function chooseBaseline(
  own: { gPerStudentDay: number | null; days: number } | null,
  c: Constants = DEFAULT_CONSTANTS,
): BaselineChoice {
  if (own && own.gPerStudentDay !== null && own.days >= c.ownBaselineMinDays) {
    return { gPerStudentDay: own.gPerStudentDay, source: "own" };
  }
  return { gPerStudentDay: c.baselineGPerStudentDay, source: "reference" };
}
