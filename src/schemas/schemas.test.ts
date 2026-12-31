// Validation fixture from BRIEF.md §6.3: negative kg, kg > 500/day and enrolment = 0 are rejected.
import { describe, expect, it } from "vitest";
import { AuditInput } from "./audit";
import { todayInMalaysia } from "./common";
import { DiversionInput, InviteInput } from "./other";

const SCHOOL = "7d4c1a2e-5b6f-4c3d-8e9f-0a1b2c3d4e5f";
const base = {
  schoolId: SCHOOL,
  auditDate: "2026-12-03",
  preKg: "4.6",
  postKg: "5.1",
  pathway: "landfill",
  enrolment: "830",
  portions: "1583",
  tubsKg: "5.7",
};

describe("AuditInput", () => {
  it("parses a form and converts kg to integer grams", () => {
    const r = AuditInput.parse({ ...base, inputKg: "", postStapleKg: "2.5", notes: "" });
    expect(r).toMatchObject({ preG: 4600, postG: 5100, postStapleG: 2500, postVegG: null, inputG: null, notes: null });
    expect(r.overwrite).toBe(false);
  });
  it("treats blank optional split fields as not recorded", () => {
    const r = AuditInput.parse({ ...base, postStapleKg: "2.5", postVegKg: "", postProteinKg: "", postOtherKg: "" });
    expect(r).toMatchObject({ postStapleG: 2500, postVegG: null, postProteinG: null, postOtherG: null });
  });
  it("works out avoidable waste from the peels, bones and shells tubs", () => {
    // Kitchen 4.6 + plate 5.1 = 9.7 kg in the base form.
    expect(AuditInput.parse({ ...base, tubsKg: "5.7" }).avoidableG).toBe(4000);
    expect(AuditInput.parse({ ...base, tubsKg: "0" }).avoidableG).toBe(9700);
    expect(AuditInput.parse({ ...base, tubsKg: "9.7" }).avoidableG).toBe(0);
    const r = AuditInput.safeParse({ ...base, tubsKg: "9.8" });
    expect(r.error?.issues[0]?.path).toEqual(["tubsKg"]);
    expect(AuditInput.parse({ ...base, preKg: "400", postKg: "400", tubsKg: "600" }).avoidableG).toBe(200000);
    expect(AuditInput.safeParse({ ...base, tubsKg: "-1" }).success).toBe(false);
  });
  it("needs the peels, bones and shells weight every day, except on entries saved without it", () => {
    const r = AuditInput.safeParse({ ...base, tubsKg: "" });
    expect(r.error?.issues[0]?.path).toEqual(["tubsKg"]);
    expect(AuditInput.safeParse({ ...base, tubsKg: "", tubsNotWeighed: "false" }).success).toBe(false);
    expect(AuditInput.parse({ ...base, tubsKg: "", tubsNotWeighed: "true" }).avoidableG).toBeNull();
  });
  it("rejects negative kg", () => {
    expect(AuditInput.safeParse({ ...base, preKg: "-1" }).success).toBe(false);
  });
  it("rejects more than 500 kg per stream", () => {
    const r = AuditInput.safeParse({ ...base, postKg: "501" });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("blocked");
  });
  it("rejects enrolment = 0", () => {
    expect(AuditInput.safeParse({ ...base, enrolment: "0" }).success).toBe(false);
  });
  it("rejects a missing reading and a future date", () => {
    expect(AuditInput.safeParse({ ...base, preKg: "" }).success).toBe(false);
    expect(AuditInput.safeParse({ ...base, auditDate: "2999-01-01" }).success).toBe(false);
  });
  it("rejects a plate split larger than the plate total", () => {
    expect(AuditInput.safeParse({ ...base, postStapleKg: "4", postVegKg: "2" }).success).toBe(false);
  });
});

describe("other schemas", () => {
  it("validates a diversion period", () => {
    const ok = DiversionInput.parse({
      schoolId: SCHOOL, periodStart: "2026-11-01", periodEnd: "2026-11-30", method: "aerobic_compost",
      divertedKg: "52.1", outputKg: "20.2", soldKg: "18", priceRm: "10", operatingCostRm: "633.33",
    });
    expect(ok).toMatchObject({ divertedG: 52100, soldG: 18000, priceSenPerKg: 1000, operatingCostSen: 63333 });
    expect(DiversionInput.safeParse({ ...ok, periodEnd: "2026-10-01", divertedKg: "1", outputKg: "2", soldKg: "0", priceRm: "1", operatingCostRm: "0" }).success).toBe(false);
  });
  it("requires a school for non-lead invites and lowercases email", () => {
    expect(InviteInput.safeParse({ email: "a@b.my", role: "field", schoolId: "" }).success).toBe(false);
    expect(InviteInput.parse({ email: " A@B.MY ", role: "lead", schoolId: "" }).email).toBe("a@b.my");
  });
  it("gives today's date in Malaysia", () => {
    expect(todayInMalaysia(new Date("2026-12-03T17:00:00Z"))).toBe("2026-12-04");
  });
});
