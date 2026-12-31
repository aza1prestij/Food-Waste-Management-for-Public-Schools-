// Golden fixtures from BRIEF.md §6.3. CI fails if any of these drift.
import { describe, expect, it } from "vitest";
import { DEFAULT_CONSTANTS } from "./constants";
import { compostYield, avoidableValueLostSen, perSchoolAnnualSen, salesSen, valuePerKgRm } from "./economics";
import { co2eTonnesPerYear, methaneMassKg, methanePotentialM3 } from "./methane";
import { annualisePerStudentKg } from "./metrics";
import { kgToGrams, rmToSen } from "./units";

describe("golden fixtures (BRIEF.md §6.3)", () => {
  it("Hulu Selangor cohort: RM/kg = 1.93 and RM/school/yr = 3,719.82", () => {
    const totalG = kgToGrams(101.3);
    const totalSen = rmToSen(195.78);
    expect(valuePerKgRm(totalSen, totalG)).toBeCloseTo(1.93, 2);
    expect(Math.abs((valuePerKgRm(totalSen, totalG) ?? 0) - 1.93)).toBeLessThanOrEqual(0.005);
    expect(perSchoolAnnualSen(totalSen, 10)).toBe(371982);
  });

  it("Hulu Selangor avoidable waste: RM195.78 ÷ 41.4 kg = RM4.73/kg", () => {
    expect(valuePerKgRm(rmToSen(195.78), kgToGrams(41.4))).toBeCloseTo(DEFAULT_CONSTANTS.valuePerAvoidableKgSen / 100, 2);
    expect(Math.abs(avoidableValueLostSen(kgToGrams(41.4)) - rmToSen(195.78))).toBeLessThanOrEqual(5);
  });

  it("per-school CH₄: 10.13 kg landfilled → 0.6015 m³/day", () => {
    expect(Math.abs(methanePotentialM3(kgToGrams(10.13)) - 0.6015)).toBeLessThanOrEqual(0.001);
  });

  it("paper CO₂e traceability: 0.6015 m³ × 365 d at GWP 25 → 3.94 t (and 157 kg CH₄)", () => {
    const c = { ...DEFAULT_CONSTANTS, schoolDaysPerYear: 365 };
    expect(Math.abs(co2eTonnesPerYear(0.6015, c) - 3.94)).toBeLessThanOrEqual(0.05);
    expect(methaneMassKg(0.6015 * 365)).toBeCloseTo(157.4, 0);
  });

  it("engine CO₂e default: 0.6015 m³ × 190 d at GWP 25 → 2.05 t", () => {
    expect(Math.abs(co2eTonnesPerYear(0.6015) - 2.05)).toBeLessThanOrEqual(0.05);
  });

  it("per student annual: 12.2 g × 190 → 2.318 kg", () => {
    expect(annualisePerStudentKg(12.2)).toBeCloseTo(2.318, 3);
  });

  it("Bangi compost: 339.5 kg → 131.5 kg is 38.7% yield; 131.5 kg at RM10 = RM1,315", () => {
    expect(compostYield(kgToGrams(131.5), kgToGrams(339.5))).toBeCloseTo(0.387, 3);
    expect(salesSen(kgToGrams(131.5), DEFAULT_CONSTANTS.compostPriceSenPerKg)).toBe(131500);
  });
});
