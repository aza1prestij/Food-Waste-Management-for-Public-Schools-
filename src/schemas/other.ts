import { z } from "zod";
import { MALAYSIAN_STATES } from "@/domain/act672";
import { rmToSen } from "@/domain/units";
import { isoDate, positiveInt, toGrams, uuid } from "./common";

export const RECOVERY_SETUPS = ["none", "leased_composter", "drum", "bsfl"] as const;
export const SCHOOL_LEVELS = ["primary", "secondary"] as const;
export const ROLES = ["field", "coordinator", "lead"] as const;
export const DIVERSION_METHODS = ["aerobic_compost", "bsfl", "other"] as const;

/** Trim and lowercase before validating, so " A@B.MY " is accepted as "a@b.my". */
const emailField = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
  z.email({ error: "Enter a valid email address." }),
);

/** kg over a whole period (many days), so no 500 kg daily cap. */
const periodKg = (label: string) =>
  z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.coerce
      .number({ error: `${label}: enter a number in kg.` })
      .min(0, { error: `${label} can't be negative.` })
      .max(100_000, { error: `${label} looks too large.` }),
  );

const money = (label: string) =>
  z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.coerce
      .number({ error: `${label}: enter an amount in RM.` })
      .min(0, { error: `${label} can't be negative.` })
      .max(1_000_000),
  );

/** Compost / BSFL period (BRIEF.md §3.2). */
export const DiversionInput = z
  .object({
    schoolId: uuid,
    periodStart: isoDate,
    periodEnd: isoDate,
    method: z.enum(DIVERSION_METHODS),
    divertedKg: periodKg("Food waste put in"),
    outputKg: periodKg("Bio-fertiliser made"),
    soldKg: periodKg("Sold"),
    priceRm: money("Price"),
    operatingCostRm: money("Lease and running cost"),
  })
  .refine((d) => d.periodEnd >= d.periodStart, { error: "The end date is before the start date.", path: ["periodEnd"] })
  .refine((d) => d.outputKg <= d.divertedKg, {
    error: "Bio-fertiliser made can't be more than the food waste put in.",
    path: ["outputKg"],
  })
  .refine((d) => d.soldKg <= d.outputKg, { error: "Sold can't be more than was made.", path: ["soldKg"] })
  .transform((d) => ({
    schoolId: d.schoolId,
    periodStart: d.periodStart,
    periodEnd: d.periodEnd,
    method: d.method,
    divertedG: toGrams(d.divertedKg),
    outputG: toGrams(d.outputKg),
    soldG: toGrams(d.soldKg),
    priceSenPerKg: rmToSen(d.priceRm),
    operatingCostSen: rmToSen(d.operatingCostRm),
  }));
export type DiversionInput = z.output<typeof DiversionInput>;

/** School profile fields (mockup 08). */
const SchoolFields = z.object({
  name: z.string().trim().min(2, { error: "Enter the school name." }).max(120),
  state: z.enum(MALAYSIAN_STATES, { error: "Choose a state." }),
  district: z.string().trim().min(2, { error: "Enter the district." }).max(80),
  level: z.enum(SCHOOL_LEVELS),
  enrolment: positiveInt("Enrolment"),
  avgDailyPortions: positiveInt("Average portions"),
  recoverySetup: z.enum(RECOVERY_SETUPS),
  /** Act 672 adoption is phased by local authority (e.g. Selangor from 2026), so the state is only a default. */
  act672: z.enum(["mandatory", "voluntary"]).optional(),
  baselineStart: z.preprocess((v) => (v === "" ? undefined : v), isoDate.optional()),
  baselineEnd: z.preprocess((v) => (v === "" ? undefined : v), isoDate.optional()),
});
const baselineOrder = {
  check: (s: { baselineStart?: string; baselineEnd?: string }) =>
    !s.baselineStart || !s.baselineEnd || s.baselineEnd >= s.baselineStart,
  params: { error: "The baseline end date is before the start date.", path: ["baselineEnd"] },
};

/** Edit an existing school. */
export const SchoolInput = SchoolFields.extend({ schoolId: uuid }).refine(baselineOrder.check, baselineOrder.params);
/** Add a school to the lead's cohort. */
export const NewSchoolInput = SchoolFields.refine(baselineOrder.check, baselineOrder.params);
export type NewSchoolInput = z.output<typeof NewSchoolInput>;
export type SchoolInput = z.output<typeof SchoolInput>;

/** Invite a user (mockup 12). Leads may invite any role within their cohort. */
export const InviteInput = z
  .object({
    email: emailField,
    role: z.enum(ROLES),
    schoolId: z.preprocess((v) => (v === "" ? undefined : v), uuid.optional()),
  })
  .refine((i) => i.role === "lead" || !!i.schoolId, {
    error: "Choose a school for field officers and coordinators.",
    path: ["schoolId"],
  });
export type InviteInput = z.output<typeof InviteInput>;

export const SignInInput = z.object({
  email: emailField,
});

/** Export request (mockup 10). */
export const ExportRequest = z
  .object({
    scope: z.union([z.literal("cohort"), uuid]),
    from: isoDate,
    to: isoDate,
    format: z.enum(["csv", "json"]),
  })
  .refine((r) => r.to >= r.from, { error: "The end date is before the start date.", path: ["to"] });
