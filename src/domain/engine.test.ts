import { describe, expect, it } from "vitest";
import { isAct672State } from "./act672";
import { avoidableFromTubsG, logWarnings, mondayOf, summarise, weeklyTrend, type AuditRecord } from "./audit";
import { addDays, dateRange, isSchoolBreak, isWeekday, kpmGroup, operatingDays, weekendDays } from "./calendar";
import { DEFAULT_CONSTANTS } from "./constants";
import {
  annualiseSen,
  breakEvenKg,
  compostYield,
  avoidableValueLostSen,
  foodValueLostSen,
  netMarginSen,
  perSchoolAnnualSen,
  valuePerKgRm,
} from "./economics";
import {
  dayOfMonth,
  fmtDate,
  fmtDateLong,
  fmtDateShort,
  fmtInt,
  fmtKgFromG,
  fmtNumber,
  fmtPct,
  fmtRm,
  weekdayShort,
} from "./format";
import { chooseBaseline, avoidableReduction, fwiIndex, kpiProgress, shareOfTarget } from "./kpi";
import { co2eTonnes, methaneAvoidedM3 } from "./methane";
import { diversionRate, inputLossRatio, perCapitaG, perPortionG, preConsumerShare } from "./metrics";
import { gramsToKg, kgToGrams, ratio, senToRm } from "./units";

const day = (over: Partial<AuditRecord> = {}): AuditRecord => ({
  auditDate: "2026-12-03",
  preG: 4600,
  postG: 5100,
  postStapleG: null,
  postVegG: null,
  postProteinG: null,
  postOtherG: null,
  avoidableG: null,
  inputG: null,
  pathway: "landfill",
  enrolment: 830,
  portions: 1583,
  ...over,
});

describe("units", () => {
  it("converts kg to integer grams once, rounding float noise", () => {
    expect(kgToGrams(0.1 + 0.2)).toBe(300);
    expect(kgToGrams(9.7)).toBe(9700);
    expect(gramsToKg(9700)).toBe(9.7);
    expect(senToRm(26430)).toBe(264.3);
  });
  it("returns null instead of dividing by zero", () => {
    expect(ratio(5, 0)).toBeNull();
    expect(ratio(5, null)).toBeNull();
    expect(ratio(5, undefined)).toBeNull();
    expect(ratio(5, 2)).toBe(2.5);
  });
});

describe("metrics", () => {
  it("computes per-capita, per-portion and input loss", () => {
    expect(perCapitaG(9700, 830)).toBeCloseTo(11.69, 2);
    expect(perPortionG(9700, 1583)).toBeCloseTo(6.13, 2);
    expect(inputLossRatio(9700, 58000)).toBeCloseTo(0.167, 3);
    expect(inputLossRatio(9700, null)).toBeNull();
    expect(perCapitaG(9700, 0)).toBeNull();
    expect(diversionRate(0, 0)).toBeNull();
    expect(preConsumerShare(4840, 10130)).toBeCloseTo(0.478, 3);
  });
});

describe("economics", () => {
  it("values food lost at RM1.93/kg", () => {
    expect(foodValueLostSen(9700)).toBe(1872);
    expect(annualiseSen(1955)).toBe(371450);
    expect(valuePerKgRm(100, 0)).toBeNull();
    expect(perSchoolAnnualSen(19578, 0)).toBeNull();
  });
  it("computes compost margin and break-even", () => {
    expect(netMarginSen(18000, 1000, 63333)).toBe(-45333);
    expect(breakEvenKg(63333, 1000)).toBeCloseTo(63.3, 1);
    expect(breakEvenKg(63333, 0)).toBeNull();
    expect(compostYield(1, 0)).toBeNull();
  });
});

describe("methane", () => {
  it("counts avoided CH₄ with the same L0", () => {
    expect(methaneAvoidedM3(52100)).toBeCloseTo(3.094, 3);
    expect(co2eTonnes(0)).toBe(0);
  });
});

describe("kpi", () => {
  it("computes reduction, FWI index and target share", () => {
    expect(kpiProgress(10.9, 12.2)).toBeCloseTo(0.107, 3);
    expect(fwiIndex(10.9, 12.2)).toBeCloseTo(89.3, 1);
    expect(kpiProgress(1, 0)).toBeNull();
    expect(fwiIndex(1, 0)).toBeNull();
    expect(shareOfTarget(0.107, 0.2)).toBeCloseTo(0.535, 3);
    expect(shareOfTarget(0.5, 0.2)).toBe(1);
    expect(shareOfTarget(-0.1, 0.2)).toBe(0);
    expect(shareOfTarget(null, 0.2)).toBe(0);
    expect(shareOfTarget(0.1, 0)).toBe(0);
  });
  it("uses the school's own baseline only after 10 audit days", () => {
    expect(chooseBaseline(null)).toEqual({ gPerStudentDay: 12.2, source: "reference" });
    expect(chooseBaseline({ gPerStudentDay: 11, days: 9 }).source).toBe("reference");
    expect(chooseBaseline({ gPerStudentDay: null, days: 12 }).source).toBe("reference");
    expect(chooseBaseline({ gPerStudentDay: 11, days: 10 })).toEqual({ gPerStudentDay: 11, source: "own" });
  });
});

describe("avoidable waste target", () => {
  it("needs ten avoidable days in the school's own baseline and never uses the reference", () => {
    expect(avoidableReduction(4, { gPerStudentDay: 5, days: 10 })).toBeCloseTo(0.2, 5);
    expect(avoidableReduction(4, { gPerStudentDay: 5, days: 9 })).toBeNull();
    expect(avoidableReduction(4, { gPerStudentDay: null, days: 12 })).toBeNull();
    expect(avoidableReduction(4, null)).toBeNull();
    expect(avoidableReduction(null, { gPerStudentDay: 5, days: 10 })).toBeNull();
  });
  it("values avoidable waste at RM4.73/kg", () => {
    expect(avoidableValueLostSen(1000)).toBe(473);
  });
});

describe("summarise", () => {
  it("is Σ grams ÷ Σ enrolment-days, not an average of averages", () => {
    const s = summarise([day({ enrolment: 100, preG: 1000, postG: 0 }), day({ enrolment: 900, preG: 9000, postG: 0 })]);
    expect(s.gPerStudentDay).toBe(10);
  });

  it("splits landfill vs diverted and computes all period figures", () => {
    const s = summarise([
      day({ inputG: 58000, postStapleG: 2500, postVegG: 1500, postProteinG: 700, postOtherG: 400 }),
      day({ auditDate: "2026-12-02", pathway: "aerobic_compost" }),
      day({ auditDate: "2026-12-01", pathway: "other" }),
    ]);
    expect(s.operatingDays).toBe(3);
    expect(s.totalG).toBe(29100);
    expect(s.landfilledG).toBe(9700);
    expect(s.divertedG).toBe(9700);
    expect(s.diversionRate).toBeCloseTo(1 / 3, 5);
    expect(s.inputLoss).toBeCloseTo(9700 / 58000, 5);
    expect(s.composition?.staple).toBeCloseTo(2500 / 5100, 5);
    expect(s.composition?.daysWithSplit).toBe(1);
    expect(s.kgPerDay).toBeCloseTo(9.7, 5);
    expect(s.rmLossSen).toBe(5616);
    expect(s.rmLossAnnualisedSen).toBe(355680);
    expect(s.co2eTPerYear).toBeGreaterThan(0);
    expect(s.kgPerStudentYear).toBeCloseTo(2.22, 2);
  });

  it("reports avoidable waste only from days it was separated, and values it at the avoidable rate", () => {
    const s = summarise([
      day({ avoidableG: 4000, enrolment: 800 }),
      day({ auditDate: "2026-12-02", enrolment: 1000 }),
      day({ auditDate: "2026-12-01", avoidableG: 0, enrolment: 200 }),
    ]);
    expect(s.avoidableDays).toBe(2);
    expect(s.avoidableG).toBe(4000);
    expect(s.unavoidableG).toBe(19400 - 4000);
    expect(s.avoidableGPerStudentDay).toBe(4);
    expect(s.avoidableShare).toBeCloseTo(4000 / 19400, 5);
    expect(s.rmLossSen).toBe(1892 + 1872 + 0);
    expect(s.rmLossAnnualisedSen).toBeGreaterThan(0);
  });

  it("gets avoidable waste by taking the peels, bones and shells tubs off the total", () => {
    // Kasavan et al. (2021): 101.3 kg a day less 59.9 kg unavoidable is 41.4 kg avoidable.
    expect(avoidableFromTubsG({ preG: 48400, postG: 52900 }, 59900)).toBe(41400);
    expect(avoidableFromTubsG(day(), null)).toBeNull();
  });

  it("returns nulls for an empty period", () => {
    const s = summarise([]);
    expect(s.gPerStudentDay).toBeNull();
    expect(s.kgPerDay).toBeNull();
    expect(s.kgPerStudentYear).toBeNull();
    expect(s.rmLossAnnualisedSen).toBeNull();
    expect(s.co2eTPerYear).toBeNull();
    expect(s.composition).toBeNull();
    expect(s.inputLoss).toBeNull();
    expect(s.avoidableDays).toBe(0);
    expect(s.avoidableGPerStudentDay).toBeNull();
    expect(s.avoidableShare).toBeNull();
  });
});

describe("warnings and trend", () => {
  it("warns above 50 kg/stream and on a likely grams entry", () => {
    expect(logWarnings({ preKg: 62, postKg: 5, enrolment: 830 })).toMatchObject({ preHigh: true, postHigh: false });
    expect(logWarnings({ preKg: 4.6, postKg: 51, enrolment: 830 }).postHigh).toBe(true);
    expect(logWarnings({ preKg: 46, postKg: 51, enrolment: 50 }).maybeGrams).toBe(true);
    expect(logWarnings({ preKg: 4.6, postKg: 5.1, enrolment: 0 }).maybeGrams).toBe(false);
  });

  it("groups days into Monday-start weeks", () => {
    expect(mondayOf("2026-12-03")).toBe("2026-11-30");
    expect(mondayOf("2026-11-30")).toBe("2026-11-30");
    expect(mondayOf("2026-12-06")).toBe("2026-11-30");
    const t = weeklyTrend([day(), day({ auditDate: "2026-11-27" }), day({ auditDate: "2026-12-01" })]);
    expect(t.map((w) => w.weekStart)).toEqual(["2026-11-23", "2026-11-30"]);
    expect(t[1]?.days).toBe(2);
    expect(t[1]?.preGPerStudentDay).toBeCloseTo(4600 / 830, 5);
    expect(t[1]?.postGPerStudentDay).toBeCloseTo(5100 / 830, 5);
  });
});

describe("calendar and Act 672", () => {
  it("knows weekends by state", () => {
    expect(weekendDays("Selangor")).toEqual([0, 6]);
    expect(weekendDays("Kelantan")).toEqual([5, 6]);
    expect(isWeekday("2026-12-04", "Selangor")).toBe(true);
    expect(isWeekday("2026-12-04", "Kedah")).toBe(false);
    expect(dateRange("2026-11-30", "2026-12-02")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(operatingDays("2026-11-27", "2026-12-01", "Selangor")).toEqual(["2026-11-27", "2026-11-30", "2026-12-01"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("skips KPM school breaks by state group", () => {
    expect(kpmGroup("Selangor")).toBe("B");
    expect(kpmGroup("Kelantan")).toBe("A");
    expect(isSchoolBreak("2027-03-14", "Selangor")).toBe(true);
    expect(isSchoolBreak("2027-03-14", "Kedah")).toBe(false);
    expect(isSchoolBreak("2027-03-15", "Selangor")).toBe(false);
    // 22 May – 6 Jun 2027 is the mid-year break for Kumpulan B
    expect(operatingDays("2027-05-17", "2027-06-11", "Selangor")).toEqual([
      "2027-05-17", "2027-05-18", "2027-05-19", "2027-05-20", "2027-05-21",
      "2027-06-07", "2027-06-08", "2027-06-09", "2027-06-10", "2027-06-11",
    ]);
    expect(operatingDays("2026-12-07", "2027-01-08", "Selangor")[0]).toBe("2027-01-04");
  });
  it("flags Act 672 states", () => {
    expect(isAct672State("Johor")).toBe(true);
    expect(isAct672State("Selangor")).toBe(false);
  });
});

describe("format", () => {
  it("renders null as a dash and formats units", () => {
    expect(fmtNumber(null)).toBe("—");
    expect(fmtNumber(Number.NaN)).toBe("—");
    expect(fmtNumber(10.94)).toBe("10.9");
    expect(fmtInt(1583)).toBe("1,583");
    expect(fmtKgFromG(9700)).toBe("9.7");
    expect(fmtKgFromG(null)).toBe("—");
    expect(fmtRm(26430)).toBe("RM 264.30");
    expect(fmtRm(null)).toBe("—");
    expect(fmtPct(0.3871)).toBe("38.7%");
    expect(fmtPct(null)).toBe("—");
  });
  it("formats dates without the clock", () => {
    expect(fmtDate("2026-12-03")).toBe("Thu 3 Dec 2026");
    expect(fmtDateShort("2026-12-03")).toBe("Thu, 3 Dec");
    expect(fmtDateLong("2026-12-03")).toBe("Thursday, 3 Dec");
    expect(weekdayShort("2026-12-03")).toBe("Thu");
    expect(dayOfMonth("2026-12-03")).toBe(3);
    expect(DEFAULT_CONSTANTS.gwpCh4).toBe(25);
  });
});
