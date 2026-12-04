// Core per-day metrics (BRIEF.md §6). Inputs are integer grams; outputs are plain numbers.
import { DEFAULT_CONSTANTS, type Constants } from "./constants";
import { ratio } from "./units";

/** g per student per day. null when enrolment is 0. */
export const perCapitaG = (totalG: number, enrolment: number): number | null => ratio(totalG, enrolment);

/** g per portion per day. null when portions is 0. */
export const perPortionG = (totalG: number, portions: number): number | null => ratio(totalG, portions);

/** Share of food input wasted. null when no input weight was recorded. */
export const inputLossRatio = (totalG: number, inputG: number | null): number | null => ratio(totalG, inputG);

/** kg per student per year from a g/student/day figure. 12.2 g × 190 d = 2.318 kg. */
export const annualisePerStudentKg = (gPerStudentDay: number, c: Constants = DEFAULT_CONSTANTS): number =>
  (gPerStudentDay * c.schoolDaysPerYear) / 1000;

/** Share of total waste that went to compost or BSFL. */
export const diversionRate = (divertedG: number, totalG: number): number | null => ratio(divertedG, totalG);

/** Pre-consumer (kitchen) share of the total. */
export const preConsumerShare = (preG: number, totalG: number): number | null => ratio(preG, totalG);
