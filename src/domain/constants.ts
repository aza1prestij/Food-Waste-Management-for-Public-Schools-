// Every constant used by the engine, with its source (BRIEF.md §6.2, §10).
// Bump CONSTANTS_VERSION whenever a value changes; it is written into every export.

export const CONSTANTS_VERSION = "2026.12-2";

export interface Constants {
  /** Operating school days per year. ADR-005: 190, not 365. */
  schoolDaysPerYear: number;
  /** Average over all waste, used only when avoidable waste was not separated. RM195.78 / 101.3 kg = RM1.93/kg (Kasavan et al., 2021; LeapSpace extract). */
  valuePerKgSen: number;
  /**
   * Value of avoidable waste, sen per kg. RM195.78 / 41.4 kg = RM4.73/kg: the study's ringgit figure covers
   * only the edible food left uneaten (Kasavan et al., 2021, doi 10.1016/j.resconrec.2020.105176).
   */
  valuePerAvoidableKgSen: number;
  /** Localised ultimate methane potential L0, m³ CH₄ per Mg cooked food waste (Yasim & Buyong, 2023). */
  l0M3PerMg: number;
  /** CH₄ density at STP, kg/m³. */
  ch4DensityKgPerM3: number;
  /** Global warming potential of CH₄ (AR4, 100-yr). ADR-006: 25 to match the paper; shown as an assumption. */
  gwpCh4: number;
  /** Compost sale price, sen per kg (Bathmanathan, Rajadurai & Alahakone, 2023). */
  compostPriceSenPerKg: number;
  /** Leased composter cost, sen per month (Bathmanathan et al., 2023). */
  composterLeaseSenPerMonth: number;
  /** Hulu Selangor reference: g food waste per student per day (Kasavan et al., 2021). */
  baselineGPerStudentDay: number;
  /** Hulu Selangor reference: g per portion per day. */
  baselineGPerPortionDay: number;
  /** Share of food input wasted in the Hulu Selangor study. */
  baselineInputLoss: number;
  /** Programme KPI: cut in total food waste per capita, and in avoidable waste per capita, within two terms. */
  kpiPlateWasteReduction: number;
  /** SDG 12.3: halve food waste per capita by 2030. */
  sdg123Reduction2030: number;
  /** Your own baseline replaces the reference once it has this many audit days. */
  ownBaselineMinDays: number;
}

export const DEFAULT_CONSTANTS: Readonly<Constants> = Object.freeze({
  schoolDaysPerYear: 190,
  valuePerKgSen: 193,
  valuePerAvoidableKgSen: 473,
  l0M3PerMg: 59.38,
  ch4DensityKgPerM3: 0.717,
  gwpCh4: 25,
  compostPriceSenPerKg: 1000,
  composterLeaseSenPerMonth: 63333,
  baselineGPerStudentDay: 12.2,
  baselineGPerPortionDay: 6.4,
  baselineInputLoss: 0.174,
  kpiPlateWasteReduction: 0.2,
  sdg123Reduction2030: 0.5,
  ownBaselineMinDays: 10,
});

/** Reference only (not used in formulas): BMP 328.39 ml CH₄/g VS (Yasim & Buyong, 2023). */
export const BMP_ML_CH4_PER_G_VS = 328.39;
/** Disclaimer text only; no first-order-decay model in the MVP (Yasim et al., 2025). */
export const DECAY_K_PER_YEAR = 0.078;

/** Soft warning above this many kg per stream per day; hard cap at the second value. */
export const SOFT_WARN_KG_PER_STREAM = 50;
export const HARD_CAP_KG_PER_STREAM = 500;
/** "Did you mean grams?" prompt when g/student exceeds this multiple of the reference. */
export const GRAMS_PROMPT_MULTIPLE = 10;
