import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db/client";
import type { Session } from "./auth";
import { AppError, notFound } from "./errors";

// Roles grid (PLAYBOOK.md §5). Every check is on the server. Another school's record is a 404.

export type School = typeof schema.schools.$inferSelect;

/** Load a school the user may read, or throw not-found. */
export async function assertCanReadSchool(session: Session, schoolId: string): Promise<School> {
  const [school] = await db
    .select()
    .from(schema.schools)
    .where(and(eq(schema.schools.id, schoolId), eq(schema.schools.cohortId, session.cohortId)))
    .limit(1);
  if (!school) throw notFound();
  if (session.role !== "lead" && !session.schoolRoles.has(schoolId)) throw notFound();
  return school;
}

/** Field officers and coordinators log audits and compost for their assigned schools. Leads read only. */
export async function assertCanLogForSchool(session: Session, schoolId: string): Promise<School> {
  const school = await assertCanReadSchool(session, schoolId);
  if (!session.schoolRoles.has(schoolId)) {
    throw new AppError("forbidden", "Programme leads can view but not log for a school.");
  }
  return school;
}

/** Coordinators edit their own school's profile; programme leads manage the cohort registry (ADR-017). */
export async function assertCanEditSchool(session: Session, schoolId: string): Promise<School> {
  const school = await assertCanReadSchool(session, schoolId);
  if (session.role !== "lead" && session.schoolRoles.get(schoolId) !== "coordinator") {
    throw new AppError("forbidden", "Only the school's coordinator or a programme lead can edit its profile.");
  }
  return school;
}

/** Coordinators export their own school; leads export the cohort. */
export async function assertCanExportSchool(session: Session, schoolId: string): Promise<School> {
  const school = await assertCanReadSchool(session, schoolId);
  if (session.role !== "lead" && session.schoolRoles.get(schoolId) !== "coordinator") {
    throw new AppError("forbidden", "Only coordinators and programme leads can export.");
  }
  return school;
}

export function assertLead(session: Session): void {
  if (session.role !== "lead") throw notFound();
}

/** Schools visible to this user, scoped on the server. There is no unscoped list. */
export async function listVisibleSchools(session: Session): Promise<School[]> {
  const all = await db
    .select()
    .from(schema.schools)
    .where(eq(schema.schools.cohortId, session.cohortId))
    .orderBy(schema.schools.name);
  return session.role === "lead" ? all : all.filter((s) => session.schoolRoles.has(s.id));
}

/** Roles a user may perform on a school, for showing or hiding buttons. */
export function schoolPermissions(session: Session, schoolId: string) {
  const role = session.schoolRoles.get(schoolId);
  return {
    canLog: !!role,
    canEditProfile: session.role === "lead" || role === "coordinator",
    canExport: session.role === "lead" || role === "coordinator",
  };
}
