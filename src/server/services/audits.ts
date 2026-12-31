import "server-only";
import { and, asc, between, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db/client";
import type { AuditRecord } from "@/domain/audit";
import type { AuditInput } from "@/schemas/audit";
import { assertCanLogForSchool, assertCanReadSchool } from "../access";
import type { Session } from "../auth";

export type AuditRow = typeof schema.wasteAudits.$inferSelect;

export const toRecord = (r: AuditRow): AuditRecord => ({
  auditDate: r.auditDate,
  preG: r.preG,
  postG: r.postG,
  postStapleG: r.postStapleG,
  postVegG: r.postVegG,
  postProteinG: r.postProteinG,
  postOtherG: r.postOtherG,
  avoidableG: r.avoidableG,
  inputG: r.inputG,
  pathway: r.pathway,
  enrolment: r.enrolmentSnapshot,
  portions: r.portionsSnapshot,
});

export type LogAuditOutcome =
  | { status: "saved"; auditDate: string }
  | { status: "exists"; existing: AuditRow };

/** Version token for optimistic concurrency on a day's audit. */
export const auditVersion = (r: Pick<AuditRow, "updatedAt">) => r.updatedAt.toISOString();

const isUniqueViolation = (err: unknown) =>
  typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "23505";

/**
 * Save one day's audit (ARCHITECTURE.md §9.1). One audit per school per day: an existing day
 * is only replaced after the user confirms, and the old values go to the change log.
 */
export async function logAudit(session: Session, input: AuditInput): Promise<LogAuditOutcome> {
  await assertCanLogForSchool(session, input.schoolId);
  try {
    return await writeAudit(session, input);
  } catch (err) {
    // Two first saves for the same day at once: the unique constraint stops the second one.
    if (!isUniqueViolation(err)) throw err;
    const existing = await getAudit(session, input.schoolId, input.auditDate);
    if (!existing) throw err;
    return { status: "exists", existing };
  }
}

async function writeAudit(session: Session, input: AuditInput): Promise<LogAuditOutcome> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(schema.wasteAudits)
      .where(and(eq(schema.wasteAudits.schoolId, input.schoolId), eq(schema.wasteAudits.auditDate, input.auditDate)))
      .for("update")
      .limit(1);

    const values = {
      preG: input.preG,
      postG: input.postG,
      postStapleG: input.postStapleG,
      postVegG: input.postVegG,
      postProteinG: input.postProteinG,
      postOtherG: input.postOtherG,
      avoidableG: input.avoidableG,
      inputG: input.inputG,
      pathway: input.pathway,
      enrolmentSnapshot: input.enrolment,
      portionsSnapshot: input.portions,
      notes: input.notes,
      updatedBy: session.email,
      updatedAt: new Date(),
    };

    // Replace only with explicit confirmation of the exact version the user saw.
    if (existing && (!input.overwrite || input.expectedVersion !== auditVersion(existing))) {
      return { status: "exists", existing } as const;
    }

    if (existing) {
      await tx.update(schema.wasteAudits).set(values).where(eq(schema.wasteAudits.id, existing.id));
      await tx.insert(schema.auditEvents).values({
        actor: session.email,
        entity: "waste_audit",
        entityId: existing.id,
        action: "replace",
        before: existing,
        after: values,
      });
    } else {
      const [row] = await tx
        .insert(schema.wasteAudits)
        .values({ ...values, schoolId: input.schoolId, auditDate: input.auditDate, createdBy: session.email })
        .returning({ id: schema.wasteAudits.id });
      await tx.insert(schema.auditEvents).values({
        actor: session.email,
        entity: "waste_audit",
        entityId: row!.id,
        action: "create",
        after: values,
      });
    }
    return { status: "saved", auditDate: input.auditDate } as const;
  });
}

/** Audits for one school in a period, newest first. */
export async function listAudits(session: Session, schoolId: string, from: string, to: string): Promise<AuditRow[]> {
  await assertCanReadSchool(session, schoolId);
  return db
    .select()
    .from(schema.wasteAudits)
    .where(and(eq(schema.wasteAudits.schoolId, schoolId), between(schema.wasteAudits.auditDate, from, to)))
    .orderBy(desc(schema.wasteAudits.auditDate));
}

export async function getAudit(session: Session, schoolId: string, date: string): Promise<AuditRow | null> {
  await assertCanReadSchool(session, schoolId);
  const [row] = await db
    .select()
    .from(schema.wasteAudits)
    .where(and(eq(schema.wasteAudits.schoolId, schoolId), eq(schema.wasteAudits.auditDate, date)))
    .limit(1);
  return row ?? null;
}

/** Audits for many schools (already access-checked by the caller via listVisibleSchools). */
export async function auditsForSchools(schoolIds: string[], from: string, to: string): Promise<AuditRow[]> {
  if (!schoolIds.length) return [];
  return db
    .select()
    .from(schema.wasteAudits)
    .where(and(inArray(schema.wasteAudits.schoolId, schoolIds), between(schema.wasteAudits.auditDate, from, to)))
    .orderBy(asc(schema.wasteAudits.auditDate));
}

/** Most recent audit for a school, if any. */
export async function lastAudit(session: Session, schoolId: string): Promise<AuditRow | null> {
  await assertCanReadSchool(session, schoolId);
  const [row] = await db
    .select()
    .from(schema.wasteAudits)
    .where(eq(schema.wasteAudits.schoolId, schoolId))
    .orderBy(desc(schema.wasteAudits.auditDate))
    .limit(1);
  return row ?? null;
}
