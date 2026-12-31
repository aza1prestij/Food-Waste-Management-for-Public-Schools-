import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { summarise, weeklyTrend, type Summary, type WeekPoint } from "@/domain/audit";
import { addDays, operatingDays } from "@/domain/calendar";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { chooseBaseline, avoidableReduction, fwiIndex, kpiProgress, type BaselineChoice } from "@/domain/kpi";
import { todayInMalaysia } from "@/schemas/common";
import { assertCanReadSchool, listVisibleSchools, type School } from "../access";
import type { Session } from "../auth";
import { auditsForSchools, toRecord, type AuditRow } from "./audits";

export interface Period {
  from: string;
  to: string;
  label: string;
  key: "term" | "4w" | "all";
}

/** Period presets. "This term" runs from the cohort start (term dates aren't modelled yet). */
export async function resolvePeriod(session: Session, key: string | undefined): Promise<Period> {
  const today = todayInMalaysia();
  const [cohort] = await db.select().from(schema.cohorts).where(eq(schema.cohorts.id, session.cohortId)).limit(1);
  const start = cohort?.startDate ?? addDays(today, -90);
  if (key === "4w") return { from: addDays(today, -27), to: today, label: "Last 4 weeks", key: "4w" };
  if (key === "all") return { from: "2000-01-01", to: today, label: "All time", key: "all" };
  return { from: start, to: today, label: "This term", key: "term" };
}

export interface SchoolStats {
  school: School;
  summary: Summary;
  expectedDays: number;
  baseline: BaselineChoice;
  reduction: number | null;
  fwi: number | null;
  ownBaselineDays: number;
  /** Cut in avoidable waste vs the school's own baseline; null until that baseline has enough avoidable days. */
  avoidableReduction: number | null;
  avoidableBaselineDays: number;
}

/** Period stats for one school. `allRows` may reach back further to cover its own baseline period. */
function statsFor(school: School, allRows: AuditRow[], period: Period, today: string): SchoolStats {
  const all = allRows.map(toRecord);
  const records = all.filter((r) => r.auditDate >= period.from && r.auditDate <= period.to);
  const summary = summarise(records);
  let ownBaselineDays = 0;
  let own: { gPerStudentDay: number | null; days: number } | null = null;
  let ownAvoidable: { gPerStudentDay: number | null; days: number } | null = null;
  if (school.baselineStart && school.baselineEnd) {
    const base = all.filter((r) => r.auditDate >= school.baselineStart! && r.auditDate <= school.baselineEnd!);
    ownBaselineDays = base.length;
    const b = summarise(base);
    own = { gPerStudentDay: b.gPerStudentDay, days: base.length };
    ownAvoidable = { gPerStudentDay: b.avoidableGPerStudentDay, days: b.avoidableDays };
  }
  const baseline = chooseBaseline(own);
  const current = summary.gPerStudentDay;
  const firstDay = period.key === "all" ? (records[0]?.auditDate ?? period.to) : period.from;
  const lastDay = period.to < today ? period.to : today;
  return {
    school,
    summary,
    expectedDays: firstDay <= lastDay ? operatingDays(firstDay, lastDay, school.state).length : 0,
    baseline,
    reduction: current === null ? null : kpiProgress(current, baseline.gPerStudentDay),
    fwi: current === null ? null : fwiIndex(current, baseline.gPerStudentDay),
    ownBaselineDays,
    avoidableReduction: avoidableReduction(summary.avoidableGPerStudentDay, ownAvoidable),
    avoidableBaselineDays: ownAvoidable?.days ?? 0,
  };
}

export async function schoolDashboard(session: Session, schoolId: string, period: Period) {
  const school = await assertCanReadSchool(session, schoolId);
  const from = school.baselineStart && school.baselineStart < period.from ? school.baselineStart : period.from;
  const rows = await auditsForSchools([school.id], from, period.to);
  const inPeriod = rows.filter((r) => r.auditDate >= period.from);
  const stats = statsFor(school, rows, period, todayInMalaysia());
  const trend: WeekPoint[] = weeklyTrend(inPeriod.map(toRecord));
  return { stats, trend, audits: inPeriod };
}

export async function cohortDashboard(session: Session, period: Period) {
  const schools = await listVisibleSchools(session);
  const earliest = schools.reduce((m, s) => (s.baselineStart && s.baselineStart < m ? s.baselineStart : m), period.from);
  const allRows = await auditsForSchools(
    schools.map((s) => s.id),
    earliest,
    period.to,
  );
  const rows = allRows.filter((r) => r.auditDate >= period.from);
  const today = todayInMalaysia();
  const perSchool = schools.map((s) =>
    statsFor(
      s,
      allRows.filter((r) => r.schoolId === s.id),
      period,
      today,
    ),
  );
  const cohort = summarise(rows.map(toRecord));
  const expected = perSchool.reduce((a, s) => a + s.expectedDays, 0);
  const logged = perSchool.reduce((a, s) => a + s.summary.operatingDays, 0);
  const baseline = DEFAULT_CONSTANTS.baselineGPerStudentDay;
  const [cohortRow] = await db.select().from(schema.cohorts).where(eq(schema.cohorts.id, session.cohortId)).limit(1);
  return {
    cohort: cohortRow!,
    schools: perSchool,
    summary: cohort,
    completeness: expected ? logged / expected : null,
    fwi: cohort.gPerStudentDay === null ? null : fwiIndex(cohort.gPerStudentDay, baseline),
    reduction: cohort.gPerStudentDay === null ? null : kpiProgress(cohort.gPerStudentDay, baseline),
  };
}

export async function getCohort(session: Session) {
  const [row] = await db.select().from(schema.cohorts).where(eq(schema.cohorts.id, session.cohortId)).limit(1);
  return row!;
}

export const ROLE_LABEL = { field: "Field officer", coordinator: "Coordinator", lead: "Programme lead" } as const;
