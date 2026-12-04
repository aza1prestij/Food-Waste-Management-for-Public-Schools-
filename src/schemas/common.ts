import { z } from "zod";
import { HARD_CAP_KG_PER_STREAM } from "@/domain/constants";
import { kgToGrams } from "@/domain/units";

/** Empty form fields arrive as "" — treat them as missing. */
const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

/** A kg reading from a form: 0–500, up to 3 decimals, stored as integer grams. */
export const kgField = (label: string) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label}: enter a number in kg.` })
      .min(0, { error: `${label} can't be negative.` })
      .max(HARD_CAP_KG_PER_STREAM, {
        error: `${label} over ${HARD_CAP_KG_PER_STREAM} kg is blocked. Check the scale shows kg, not g.`,
      }),
  );

/** Optional kg reading: a blank field means "not recorded". Preprocess must be outermost for that. */
export const optionalKgField = (label: string) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label}: enter a number in kg.` })
      .min(0, { error: `${label} can't be negative.` })
      .max(HARD_CAP_KG_PER_STREAM, { error: `${label} over ${HARD_CAP_KG_PER_STREAM} kg is blocked.` })
      .optional(),
  );

export const toGrams = (kg: number) => kgToGrams(kg);
export const toGramsOrNull = (kg: number | undefined) => (kg === undefined ? null : kgToGrams(kg));

export const positiveInt = (label: string) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label}: enter a whole number.` })
      .int({ error: `${label} must be a whole number.` })
      .positive({ error: `${label} must be more than 0.` })
      .max(100_000, { error: `${label} looks too large.` }),
  );

export const isoDate = z.iso.date({ error: "Enter a valid date." });

export const uuid = z.uuid({ error: "Unknown record." });

export const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

/** Checkbox / hidden boolean from FormData. */
export const formBoolean = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** Today's date in Malaysia (UTC+8) as YYYY-MM-DD. */
export function todayInMalaysia(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
}
