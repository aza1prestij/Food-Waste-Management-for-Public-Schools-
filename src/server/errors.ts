import "server-only";
import type { ZodError } from "zod";

// Typed errors → polite message for the user, detail to server logs only (ARCHITECTURE.md §13).
export class AppError extends Error {
  constructor(
    public readonly kind: "unauthorized" | "forbidden" | "not_found" | "validation" | "conflict",
    message: string,
  ) {
    super(message);
  }
}

/** Another school's record is reported as not found, so IDs can't be probed (ARCHITECTURE.md §8.2). */
export const notFound = () => new AppError("not_found", "We couldn't find that record.");

export type FieldErrors = Record<string, string>;

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: FieldErrors };

export function fieldErrorsFrom(error: ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const invalid = (error: ZodError): ActionResult<never> => ({
  ok: false,
  message: "Some fields need fixing.",
  fieldErrors: fieldErrorsFrom(error),
});

/** Log the detail privately and return a safe message. Never an empty catch. */
export function failure(where: string, err: unknown): ActionResult<never> {
  if (err instanceof AppError && err.kind !== "conflict") {
    return { ok: false, message: err.message };
  }
  console.error(JSON.stringify({ level: "error", where, error: err instanceof Error ? err.message : String(err) }));
  return { ok: false, message: "Not saved. Your numbers are still here. Try again in a moment." };
}

export function log(event: string, data: Record<string, unknown>) {
  console.log(JSON.stringify({ level: "info", event, ...data }));
}
