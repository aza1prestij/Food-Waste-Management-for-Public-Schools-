// Database schema as code (ARCHITECTURE.md §7). Change this file → `npm run db:generate`
// → commit the SQL file in drizzle/ → review it. Never `drizzle-kit push`.
// Weights are integer grams, money is integer sen (ADR-003). Derived metrics are never stored (ADR-004).
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const pathwayEnum = pgEnum("pathway", ["landfill", "aerobic_compost", "bsfl", "other"]);
export const levelEnum = pgEnum("school_level", ["primary", "secondary"]);
export const recoveryEnum = pgEnum("recovery_setup", ["none", "leased_composter", "drum", "bsfl"]);
export const roleEnum = pgEnum("role", ["field", "coordinator", "lead"]);
export const diversionMethodEnum = pgEnum("diversion_method", ["aerobic_compost", "bsfl", "other"]);
export const memberStatusEnum = pgEnum("member_status", ["invited", "active", "disabled"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const cohorts = pgTable("cohorts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  district: text("district").notNull(),
  startDate: date("start_date").notNull(),
  createdAt: timestamps.createdAt,
});

export const schools = pgTable(
  "schools",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohorts.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    district: text("district").notNull(),
    state: text("state").notNull(),
    act672: boolean("act672").notNull(),
    level: levelEnum("level").notNull(),
    enrolment: integer("enrolment").notNull(),
    avgDailyPortions: integer("avg_daily_portions").notNull(),
    recoverySetup: recoveryEnum("recovery_setup").notNull().default("none"),
    baselineStart: date("baseline_start"),
    baselineEnd: date("baseline_end"),
    ...timestamps,
  },
  (t) => [
    check("schools_enrolment_positive", sql`${t.enrolment} > 0`),
    check("schools_portions_positive", sql`${t.avgDailyPortions} > 0`),
    check(
      "schools_baseline_order",
      sql`${t.baselineStart} IS NULL OR ${t.baselineEnd} IS NULL OR ${t.baselineEnd} >= ${t.baselineStart}`,
    ),
    index("schools_cohort_idx").on(t.cohortId),
  ],
);

const MAX_G = 500_000; // 500 kg per stream per day

export const wasteAudits = pgTable(
  "waste_audits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "restrict" }),
    auditDate: date("audit_date").notNull(),
    preG: integer("pre_g").notNull(),
    postG: integer("post_g").notNull(),
    postStapleG: integer("post_staple_g"),
    postVegG: integer("post_veg_g"),
    postProteinG: integer("post_protein_g"),
    postOtherG: integer("post_other_g"),
    /** Avoidable part of kitchen + plate waste (no peelings, bones, shells). null = not separated that day (ADR-021). */
    avoidableG: integer("avoidable_g"),
    inputG: integer("input_g"),
    pathway: pathwayEnum("pathway").notNull(),
    enrolmentSnapshot: integer("enrolment_snapshot").notNull(),
    portionsSnapshot: integer("portions_snapshot").notNull(),
    notes: text("notes"),
    createdBy: text("created_by").notNull(),
    updatedBy: text("updated_by").notNull(),
    ...timestamps,
  },
  (t) => [
    unique("waste_audits_school_day_uq").on(t.schoolId, t.auditDate),
    check("waste_audits_pre_range", sql`${t.preG} BETWEEN 0 AND ${sql.raw(String(MAX_G))}`),
    check("waste_audits_post_range", sql`${t.postG} BETWEEN 0 AND ${sql.raw(String(MAX_G))}`),
    check(
      "waste_audits_split_nonneg",
      sql`coalesce(${t.postStapleG},0) >= 0 AND coalesce(${t.postVegG},0) >= 0 AND coalesce(${t.postProteinG},0) >= 0 AND coalesce(${t.postOtherG},0) >= 0`,
    ),
    check(
      "waste_audits_split_le_post",
      sql`coalesce(${t.postStapleG},0) + coalesce(${t.postVegG},0) + coalesce(${t.postProteinG},0) + coalesce(${t.postOtherG},0) <= ${t.postG}`,
    ),
    check(
      "waste_audits_avoidable_range",
      sql`${t.avoidableG} IS NULL OR (${t.avoidableG} >= 0 AND ${t.avoidableG} <= ${t.preG} + ${t.postG})`,
    ),
    check("waste_audits_input_nonneg", sql`${t.inputG} IS NULL OR ${t.inputG} >= 0`),
    check("waste_audits_enrolment_positive", sql`${t.enrolmentSnapshot} > 0`),
    check("waste_audits_portions_positive", sql`${t.portionsSnapshot} > 0`),
  ],
);

export const diversionLogs = pgTable(
  "diversion_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "restrict" }),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    method: diversionMethodEnum("method").notNull(),
    divertedG: integer("diverted_g").notNull(),
    outputG: integer("output_g").notNull(),
    soldG: integer("sold_g").notNull(),
    priceSenPerKg: integer("price_sen_per_kg").notNull(),
    operatingCostSen: integer("operating_cost_sen").notNull(),
    createdBy: text("created_by").notNull(),
    ...timestamps,
  },
  (t) => [
    check("diversion_period_order", sql`${t.periodEnd} >= ${t.periodStart}`),
    check("diversion_nonneg", sql`${t.divertedG} >= 0 AND ${t.outputG} >= 0 AND ${t.soldG} >= 0`),
    check("diversion_output_le_input", sql`${t.outputG} <= ${t.divertedG}`),
    check("diversion_sold_le_output", sql`${t.soldG} <= ${t.outputG}`),
    check("diversion_money_nonneg", sql`${t.priceSenPerKg} >= 0 AND ${t.operatingCostSen} >= 0`),
    index("diversion_school_idx").on(t.schoolId, t.periodStart),
  ],
);

/** Links a Neon Auth user (by email) to a role and a school or cohort. Invite-only (ADR-010). */
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    role: roleEnum("role").notNull(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohorts.id, { onDelete: "restrict" }),
    schoolId: uuid("school_id").references(() => schools.id, { onDelete: "restrict" }),
    status: memberStatusEnum("status").notNull().default("invited"),
    authUserId: text("auth_user_id"),
    invitedBy: text("invited_by"),
    lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique("memberships_email_school_uq").on(t.email, t.schoolId).nullsNotDistinct(),
    check("memberships_email_lower", sql`${t.email} = lower(${t.email})`),
    check("memberships_school_for_non_lead", sql`${t.role} = 'lead' OR ${t.schoolId} IS NOT NULL`),
    index("memberships_email_idx").on(t.email),
  ],
);

/** Append-only change log for data-quality disputes (ARCHITECTURE.md §15). */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actor: text("actor").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_events_entity_idx").on(t.entity, t.entityId)],
);

/** Record of each export, shown as "Recent exports". */
export const exportsLog = pgTable("exports_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  cohortId: uuid("cohort_id")
    .notNull()
    .references(() => cohorts.id, { onDelete: "restrict" }),
  actor: text("actor").notNull(),
  scopeLabel: text("scope_label").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  format: text("format").notNull(),
  rows: integer("rows").notNull(),
  constantsVersion: text("constants_version").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
