// Theoretical ultimate methane potential (BRIEF.md §6; L0 from Yasim & Buyong, 2023).
// These are modelled values, never measured emissions; real release is slow (k = 0.078/yr).
import { DEFAULT_CONSTANTS, type Constants } from "./constants";

/**
 * m³ CH₄ potential for a weight of landfilled food waste (ADR-009: landfill pathway only).
 * 10.13 kg = 0.01013 Mg × 59.38 m³/Mg = 0.6015 m³.
 */
export const methanePotentialM3 = (landfilledG: number, c: Constants = DEFAULT_CONSTANTS): number =>
  (landfilledG / 1_000_000) * c.l0M3PerMg;

/** m³ CH₄ avoided by diverting food waste away from landfill (compost or BSFL). */
export const methaneAvoidedM3 = (divertedG: number, c: Constants = DEFAULT_CONSTANTS): number =>
  methanePotentialM3(divertedG, c);

/** kg CH₄ for a volume. */
export const methaneMassKg = (m3: number, c: Constants = DEFAULT_CONSTANTS): number => m3 * c.ch4DensityKgPerM3;

/** Tonnes CO₂e for a volume of CH₄. */
export const co2eTonnes = (m3: number, c: Constants = DEFAULT_CONSTANTS): number =>
  (methaneMassKg(m3, c) * c.gwpCh4) / 1000;

/**
 * Annualised tonnes CO₂e from a per-day CH₄ volume (ADR-005).
 * Default 190 school days: 0.6015 m³ → 2.05 t. With days = 365 it reproduces the paper's 3.94 t.
 */
export const co2eTonnesPerYear = (m3PerDay: number, c: Constants = DEFAULT_CONSTANTS): number =>
  co2eTonnes(m3PerDay * c.schoolDaysPerYear, c);
