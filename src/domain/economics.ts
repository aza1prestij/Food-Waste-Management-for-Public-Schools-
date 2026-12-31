// Food value lost and compost economics (BRIEF.md §6; Bangi model, Bathmanathan et al., 2023).
import { DEFAULT_CONSTANTS, type Constants } from "./constants";
import { ratio, sen, type Sen } from "./units";

/** Food value lost for a weight of waste, in sen. 10.13 kg × RM1.93 = RM19.55. */
export const foodValueLostSen = (totalG: number, c: Constants = DEFAULT_CONSTANTS): Sen =>
  sen((totalG * c.valuePerKgSen) / 1000);

/** Food value lost when avoidable waste was weighed separately, in sen. 4.14 kg × RM4.73 = RM19.58. */
export const avoidableValueLostSen = (avoidableG: number, c: Constants = DEFAULT_CONSTANTS): Sen =>
  sen((avoidableG * c.valuePerAvoidableKgSen) / 1000);

/** Annualise a per-day amount over operating school days. */
export const annualiseSen = (perDaySen: number, c: Constants = DEFAULT_CONSTANTS): Sen =>
  sen(perDaySen * c.schoolDaysPerYear);

/** RM per kg implied by a measured cohort total. RM195.78 / 101.3 kg = RM1.93. */
export const valuePerKgRm = (totalSen: number, totalG: number): number | null => {
  const r = ratio(totalSen, totalG);
  return r === null ? null : (r * 1000) / 100;
};

/**
 * Per-school annual value from a cohort's daily total (ADR-008).
 * RM195.78 ÷ 10 schools × 190 days = RM3,719.82. The paper's formula omitted the ÷ 10.
 */
export const perSchoolAnnualSen = (
  cohortSenPerDay: number,
  schoolCount: number,
  c: Constants = DEFAULT_CONSTANTS,
): Sen | null => {
  const perSchool = ratio(cohortSenPerDay, schoolCount);
  return perSchool === null ? null : sen(perSchool * c.schoolDaysPerYear);
};

/** Bio-fertiliser yield: output kg ÷ input kg. Bangi: 131.5 / 339.5 = 38.7%. */
export const compostYield = (outputG: number, divertedG: number): number | null => ratio(outputG, divertedG);

/** Sales revenue in sen for sold weight at a price per kg. */
export const salesSen = (soldG: number, priceSenPerKg: number): Sen => sen((soldG * priceSenPerKg) / 1000);

/** Net margin for a period: sales − operating cost. Can be negative. */
export const netMarginSen = (soldG: number, priceSenPerKg: number, operatingCostSen: number): Sen =>
  sen(salesSen(soldG, priceSenPerKg) - operatingCostSen);

/** kg that must be sold to cover a cost at a price. null when price is 0. */
export const breakEvenKg = (operatingCostSen: number, priceSenPerKg: number): number | null =>
  ratio(operatingCostSen, priceSenPerKg);
