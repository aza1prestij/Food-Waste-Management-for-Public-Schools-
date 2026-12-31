import "server-only";
import { and, desc, eq, gte, lte, ne } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { isDiverted, summarise, totalOf } from "@/domain/audit";
import { isAct672State } from "@/domain/act672";
import { CONSTANTS_VERSION, DEFAULT_CONSTANTS } from "@/domain/constants";
import { fwiIndex } from "@/domain/kpi";
import type { DiversionInput, InviteInput, NewSchoolInput, SchoolInput } from "@/schemas/other";
import {
  assertCanEditSchool,
  assertCanExportSchool,
  assertCanLogForSchool,
  assertCanReadSchool,
  assertLead,
  listVisibleSchools,
} from "../access";
import type { Session } from "../auth";
import { AppError } from "../errors";
import { auditsForSchools, toRecord } from "./audits";

// ---------- Diversion (compost / BSFL) ----------

export async function logDiversion(session: Session, input: DiversionInput) {
  await assertCanLogForSchool(session, input.schoolId);
  await db.transaction(async (tx) => {
    const [overlap] = await tx
      .select({ id: schema.diversionLogs.id })
      .from(schema.diversionLogs)
      .where(
        and(
          eq(schema.diversionLogs.schoolId, input.schoolId),
          lte(schema.diversionLogs.periodStart, input.periodEnd),
          gte(schema.diversionLogs.periodEnd, input.periodStart),
        ),
      )
      .limit(1);
    if (overlap) throw new AppError("validation", "These dates overlap a period already logged. Choose dates after it.");
    const [row] = await tx
      .insert(schema.diversionLogs)
      .values({ ...input, createdBy: session.email })
      .returning({ id: schema.diversionLogs.id });
    await tx.insert(schema.auditEvents).values({
      actor: session.email,
      entity: "diversion_log",
      entityId: row!.id,
      action: "create",
      after: input,
    });
  });
}

export async function listDiversion(session: Session, schoolId: string) {
  await assertCanReadSchool(session, schoolId);
  return db
    .select()
    .from(schema.diversionLogs)
    .where(eq(schema.diversionLogs.schoolId, schoolId))
    .orderBy(desc(schema.diversionLogs.periodStart));
}

/** kg logged as compost/BSFL in daily audits over a period: pre-fills the composter input. */
export async function divertedFromAudits(session: Session, schoolId: string, from: string, to: string) {
  await assertCanReadSchool(session, schoolId);
  const rows = await auditsForSchools([schoolId], from, to);
  return rows.filter((r) => isDiverted(r.pathway)).reduce((a, r) => a + totalOf(r), 0);
}

// ---------- School registry ----------

/** Programme leads add schools to their own cohort (ADR-017). */
export async function createSchool(session: Session, input: NewSchoolInput): Promise<string> {
  assertLead(session);
  const values = {
    cohortId: session.cohortId,
    name: input.name,
    state: input.state,
    district: input.district,
    act672: input.act672 ? input.act672 === "mandatory" : isAct672State(input.state),
    level: input.level,
    enrolment: input.enrolment,
    avgDailyPortions: input.avgDailyPortions,
    recoverySetup: input.recoverySetup,
    baselineStart: input.baselineStart ?? null,
    baselineEnd: input.baselineEnd ?? null,
  };
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(schema.schools).values(values).returning({ id: schema.schools.id });
    await tx.insert(schema.auditEvents).values({
      actor: session.email,
      entity: "school",
      entityId: row!.id,
      action: "create",
      after: values,
    });
    return row!.id;
  });
}

// ---------- School profile ----------

export async function updateSchool(session: Session, input: SchoolInput) {
  const before = await assertCanEditSchool(session, input.schoolId);
  const values = {
    name: input.name,
    state: input.state,
    district: input.district,
    act672: input.act672 ? input.act672 === "mandatory" : isAct672State(input.state),
    level: input.level,
    enrolment: input.enrolment,
    avgDailyPortions: input.avgDailyPortions,
    recoverySetup: input.recoverySetup,
    baselineStart: input.baselineStart ?? null,
    baselineEnd: input.baselineEnd ?? null,
    updatedAt: new Date(),
  };
  await db.transaction(async (tx) => {
    await tx.update(schema.schools).set(values).where(eq(schema.schools.id, input.schoolId));
    await tx.insert(schema.auditEvents).values({
      actor: session.email,
      entity: "school",
      entityId: input.schoolId,
      action: "update",
      before,
      after: values,
    });
  });
}

// ---------- Export (FWI Level 2, BRIEF.md §7.3) ----------

export const EXPORT_COLUMNS = [
  "school_id",
  "school_name",
  "state",
  "act672",
  "level",
  "period_start",
  "period_end",
  "operating_days",
  "total_kg",
  "pre_consumer_kg",
  "post_consumer_kg",
  "kg_per_day",
  "kg_per_capita_day",
  "kg_per_capita_year",
  "kg_per_portion_day",
  "input_loss_ratio",
  "composition_staple",
  "composition_veg",
  "composition_protein",
  "composition_other",
  "rm_loss_period",
  "rm_loss_annualised",
  "diverted_kg",
  "diversion_rate",
  "ch4_m3_potential",
  "co2e_t_potential",
  "ch4_m3_avoided",
  "fwi_index",
  "method_notes",
  "constants_version",
  "generated_at",
  // Added in 2026.12-2; kept last so existing column positions don't move.
  "avoidable_kg",
  "unavoidable_kg",
  "avoidable_days",
  "avoidable_share",
  "avoidable_kg_per_capita_day",
] as const;
/** Modelled (theoretical) columns, highlighted in the UI. */
export const MODELLED_COLUMNS = new Set(["ch4_m3_potential", "co2e_t_potential", "ch4_m3_avoided"]);

export type ExportRow = Record<(typeof EXPORT_COLUMNS)[number], string | number | boolean | null>;

const r = (n: number | null, digits: number) => (n === null ? null : Number(n.toFixed(digits)));

export async function buildExport(
  session: Session,
  scope: "cohort" | string,
  from: string,
  to: string,
  format: "csv" | "json",
): Promise<{ rows: ExportRow[]; scopeLabel: string }> {
  let schools;
  if (scope === "cohort") {
    assertLead(session);
    schools = await listVisibleSchools(session);
  } else {
    schools = [await assertCanExportSchool(session, scope)];
  }
  const audits = await auditsForSchools(
    schools.map((s) => s.id),
    from,
    to,
  );
  const generatedAt = new Date().toISOString();
  const c = DEFAULT_CONSTANTS;

  const rows = schools.map((s): ExportRow => {
    const sm = summarise(audits.filter((a) => a.schoolId === s.id).map(toRecord));
    const notes: string[] = ["Direct weighing of pre-consumer (kitchen) and post-consumer (plate) waste. Avoidable and unavoidable follow the SWCorp 2022 waste composition categories."];
    if (sm.operatingDays < c.ownBaselineMinDays) notes.push(`Fewer than ${c.ownBaselineMinDays} audit days.`);
    notes.push(
      sm.avoidableDays
        ? `Avoidable waste separated on ${sm.avoidableDays} of ${sm.operatingDays} days; those days valued at RM${(c.valuePerAvoidableKgSen / 100).toFixed(2)}/kg avoidable, others at RM${(c.valuePerKgSen / 100).toFixed(2)}/kg of all waste.`
        : `Avoidable waste not separated; valued at RM${(c.valuePerKgSen / 100).toFixed(2)}/kg of all waste.`,
    );
    notes.push(`CH4 modelled: L0 ${c.l0M3PerMg} m3/Mg, GWP ${c.gwpCh4}, ${c.schoolDaysPerYear} d/yr; landfill pathway only.`);
    return {
      school_id: s.id,
      school_name: s.name,
      state: s.state,
      act672: s.act672,
      level: s.level,
      period_start: from,
      period_end: to,
      operating_days: sm.operatingDays,
      total_kg: r(sm.totalG / 1000, 3),
      pre_consumer_kg: r(sm.preG / 1000, 3),
      post_consumer_kg: r(sm.postG / 1000, 3),
      kg_per_day: r(sm.kgPerDay, 3),
      kg_per_capita_day: r(sm.gPerStudentDay === null ? null : sm.gPerStudentDay / 1000, 6),
      kg_per_capita_year: r(sm.kgPerStudentYear, 4),
      kg_per_portion_day: r(sm.gPerPortionDay === null ? null : sm.gPerPortionDay / 1000, 6),
      input_loss_ratio: r(sm.inputLoss, 4),
      composition_staple: r(sm.composition?.staple ?? null, 4),
      composition_veg: r(sm.composition?.veg ?? null, 4),
      composition_protein: r(sm.composition?.protein ?? null, 4),
      composition_other: r(sm.composition?.other ?? null, 4),
      rm_loss_period: r(sm.rmLossSen / 100, 2),
      rm_loss_annualised: r(sm.rmLossAnnualisedSen === null ? null : sm.rmLossAnnualisedSen / 100, 2),
      diverted_kg: r(sm.divertedG / 1000, 3),
      diversion_rate: r(sm.diversionRate, 4),
      ch4_m3_potential: r(sm.ch4M3, 4),
      co2e_t_potential: r(sm.co2eT, 4),
      ch4_m3_avoided: r(sm.ch4AvoidedM3, 4),
      fwi_index: r(sm.gPerStudentDay === null ? null : fwiIndex(sm.gPerStudentDay, c.baselineGPerStudentDay), 1),
      method_notes: notes.join(" "),
      constants_version: CONSTANTS_VERSION,
      generated_at: generatedAt,
      avoidable_kg: sm.avoidableDays ? r(sm.avoidableG / 1000, 3) : null,
      unavoidable_kg: sm.avoidableDays ? r(sm.unavoidableG / 1000, 3) : null,
      avoidable_days: sm.avoidableDays,
      avoidable_share: r(sm.avoidableShare, 4),
      avoidable_kg_per_capita_day: r(sm.avoidableGPerStudentDay === null ? null : sm.avoidableGPerStudentDay / 1000, 6),
    };
  });

  const scopeLabel = scope === "cohort" ? `Cohort (${schools.length} schools)` : schools[0]!.name;
  await db.insert(schema.exportsLog).values({
    cohortId: session.cohortId,
    actor: session.email,
    scopeLabel,
    periodStart: from,
    periodEnd: to,
    format,
    rows: rows.length,
    constantsVersion: CONSTANTS_VERSION,
  });
  return { rows, scopeLabel };
}

/** CSV with a UTF-8 BOM so Excel opens it correctly. */
export function toCsv(rows: ExportRow[]): string {
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return "";
    let s = String(v);
    // Stop spreadsheet formula injection from text such as a school name starting with "=".
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [EXPORT_COLUMNS.join(","), ...rows.map((row) => EXPORT_COLUMNS.map((c) => esc(row[c])).join(","))];
  return `﻿${lines.join("\r\n")}\r\n`;
}

export async function recentExports(session: Session, schoolIds: string[]) {
  // Coordinators see only their own exports; leads see the cohort's.
  if (session.role !== "lead" && schoolIds.length === 0) return [];
  const scope =
    session.role === "lead"
      ? eq(schema.exportsLog.cohortId, session.cohortId)
      : and(eq(schema.exportsLog.cohortId, session.cohortId), eq(schema.exportsLog.actor, session.email));
  return db.select().from(schema.exportsLog).where(scope).orderBy(desc(schema.exportsLog.at)).limit(10);
}

// ---------- Users (invite-only, ADR-010) ----------

export async function listMembers(session: Session) {
  assertLead(session);
  return db
    .select({
      id: schema.memberships.id,
      email: schema.memberships.email,
      role: schema.memberships.role,
      status: schema.memberships.status,
      schoolId: schema.memberships.schoolId,
      schoolName: schema.schools.name,
      lastSignInAt: schema.memberships.lastSignInAt,
    })
    .from(schema.memberships)
    .leftJoin(schema.schools, eq(schema.memberships.schoolId, schema.schools.id))
    .where(eq(schema.memberships.cohortId, session.cohortId))
    .orderBy(schema.memberships.email);
}

export async function inviteMember(session: Session, input: InviteInput) {
  assertLead(session);
  const schoolId = input.role === "lead" ? null : (input.schoolId ?? null);
  if (schoolId) await assertCanReadSchool(session, schoolId);
  const [dupe] = await db
    .select({ id: schema.memberships.id })
    .from(schema.memberships)
    .where(
      and(
        eq(schema.memberships.email, input.email),
        schoolId ? eq(schema.memberships.schoolId, schoolId) : eq(schema.memberships.role, "lead"),
      ),
    )
    .limit(1);
  if (dupe) throw new AppError("validation", "That person already has access to this school.");
  await db.insert(schema.memberships).values({
    email: input.email,
    role: input.role,
    cohortId: session.cohortId,
    schoolId,
    invitedBy: session.email,
  });
}

export async function setMemberStatus(session: Session, membershipId: string, status: "active" | "disabled") {
  assertLead(session);
  const [row] = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.id, membershipId), eq(schema.memberships.cohortId, session.cohortId)))
    .limit(1);
  if (!row) throw new AppError("not_found", "We couldn't find that person.");
  if (row.email === session.email) throw new AppError("validation", "You can't remove your own access.");
  await db.update(schema.memberships).set({ status, updatedAt: new Date() }).where(eq(schema.memberships.id, membershipId));
}

/** Is this email invited (and not disabled)? Checked before sending a sign-in link. */
export async function isInvited(email: string): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.memberships.id })
    .from(schema.memberships)
    .where(and(eq(schema.memberships.email, email), ne(schema.memberships.status, "disabled")))
    .limit(1);
  return !!row;
}
