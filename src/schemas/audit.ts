import { z } from "zod";
import { avoidableFromTubsG, PATHWAYS } from "@/domain/audit";
import { HARD_CAP_KG_PER_STREAM } from "@/domain/constants";
import {
  formBoolean,
  isoDate,
  kgField,
  optionalKgField,
  optionalText,
  positiveInt,
  todayInMalaysia,
  toGrams,
  toGramsOrNull,
  uuid,
} from "./common";

/** Daily audit form (BRIEF.md §3.1, §7.2). Parsed on the server for every save. */
export const AuditInput = z
  .object({
    schoolId: uuid,
    auditDate: isoDate,
    preKg: kgField("Pre-consumer (kitchen) waste"),
    postKg: kgField("Post-consumer (plate) waste"),
    postStapleKg: optionalKgField("Staple"),
    postVegKg: optionalKgField("Vegetable"),
    postProteinKg: optionalKgField("Protein"),
    postOtherKg: optionalKgField("Other"),
    /** Peels, bones and shells from both bins together, so up to twice the per-stream cap. Needed every day (ADR-024). */
    tubsKg: optionalKgField("Peels, bones and shells", HARD_CAP_KG_PER_STREAM * 2),
    /** Set only when editing an entry saved before this weight was needed, so nobody has to invent one. */
    tubsNotWeighed: formBoolean.optional(),
    inputKg: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().min(0).max(5000).optional()),
    pathway: z.enum(PATHWAYS, { error: "Choose where the waste went." }),
    enrolment: positiveInt("Enrolment"),
    portions: positiveInt("Portions"),
    notes: optionalText(500),
    /** Set after the user confirms replacing an existing entry for that day. */
    overwrite: formBoolean.optional(),
    /** The saved entry's version the user saw; a replace only goes ahead if it still matches. */
    expectedVersion: optionalText(64),
  })
  .refine((a) => a.auditDate <= todayInMalaysia(), {
    error: "The audit date can't be in the future.",
    path: ["auditDate"],
  })
  .refine(
    (a) => (a.postStapleKg ?? 0) + (a.postVegKg ?? 0) + (a.postProteinKg ?? 0) + (a.postOtherKg ?? 0) <= a.postKg + 1e-9,
    { error: "The split by type adds up to more than the post-consumer (plate) waste.", path: ["postStapleKg"] },
  )
  .refine((a) => a.tubsKg !== undefined || a.tubsNotWeighed, {
    error: "Weigh the peels, bones and shells too. Enter 0 if there were none.",
    path: ["tubsKg"],
  })
  .refine((a) => toGrams(a.tubsKg ?? 0) <= toGrams(a.preKg) + toGrams(a.postKg), {
    error: "Peels, bones and shells can't be more than pre-consumer and post-consumer waste together.",
    path: ["tubsKg"],
  })
  .transform((a) => ({
    schoolId: a.schoolId,
    auditDate: a.auditDate,
    preG: toGrams(a.preKg),
    postG: toGrams(a.postKg),
    postStapleG: toGramsOrNull(a.postStapleKg),
    postVegG: toGramsOrNull(a.postVegKg),
    postProteinG: toGramsOrNull(a.postProteinKg),
    postOtherG: toGramsOrNull(a.postOtherKg),
    avoidableG: avoidableFromTubsG({ preG: toGrams(a.preKg), postG: toGrams(a.postKg) }, toGramsOrNull(a.tubsKg)),
    inputG: toGramsOrNull(a.inputKg),
    pathway: a.pathway,
    enrolment: a.enrolment,
    portions: a.portions,
    notes: a.notes ?? null,
    overwrite: a.overwrite ?? false,
    expectedVersion: a.expectedVersion ?? null,
  }));

export type AuditInput = z.output<typeof AuditInput>;
