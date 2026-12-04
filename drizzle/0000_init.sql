CREATE TYPE "public"."diversion_method" AS ENUM('aerobic_compost', 'bsfl', 'other');--> statement-breakpoint
CREATE TYPE "public"."school_level" AS ENUM('primary', 'secondary');--> statement-breakpoint
CREATE TYPE "public"."member_status" AS ENUM('invited', 'active', 'disabled');--> statement-breakpoint
CREATE TYPE "public"."pathway" AS ENUM('landfill', 'aerobic_compost', 'bsfl', 'other');--> statement-breakpoint
CREATE TYPE "public"."recovery_setup" AS ENUM('none', 'leased_composter', 'drum', 'bsfl');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('field', 'coordinator', 'lead');--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cohorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"district" text NOT NULL,
	"start_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diversion_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"method" "diversion_method" NOT NULL,
	"diverted_g" integer NOT NULL,
	"output_g" integer NOT NULL,
	"sold_g" integer NOT NULL,
	"price_sen_per_kg" integer NOT NULL,
	"operating_cost_sen" integer NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diversion_period_order" CHECK ("diversion_logs"."period_end" >= "diversion_logs"."period_start"),
	CONSTRAINT "diversion_nonneg" CHECK ("diversion_logs"."diverted_g" >= 0 AND "diversion_logs"."output_g" >= 0 AND "diversion_logs"."sold_g" >= 0),
	CONSTRAINT "diversion_output_le_input" CHECK ("diversion_logs"."output_g" <= "diversion_logs"."diverted_g"),
	CONSTRAINT "diversion_sold_le_output" CHECK ("diversion_logs"."sold_g" <= "diversion_logs"."output_g"),
	CONSTRAINT "diversion_money_nonneg" CHECK ("diversion_logs"."price_sen_per_kg" >= 0 AND "diversion_logs"."operating_cost_sen" >= 0)
);
--> statement-breakpoint
CREATE TABLE "exports_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cohort_id" uuid NOT NULL,
	"actor" text NOT NULL,
	"scope_label" text NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"format" text NOT NULL,
	"rows" integer NOT NULL,
	"constants_version" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"role" "role" NOT NULL,
	"cohort_id" uuid NOT NULL,
	"school_id" uuid,
	"status" "member_status" DEFAULT 'invited' NOT NULL,
	"auth_user_id" text,
	"invited_by" text,
	"last_sign_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_email_school_uq" UNIQUE NULLS NOT DISTINCT("email","school_id"),
	CONSTRAINT "memberships_email_lower" CHECK ("memberships"."email" = lower("memberships"."email")),
	CONSTRAINT "memberships_school_for_non_lead" CHECK ("memberships"."role" = 'lead' OR "memberships"."school_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cohort_id" uuid NOT NULL,
	"name" text NOT NULL,
	"district" text NOT NULL,
	"state" text NOT NULL,
	"act672" boolean NOT NULL,
	"level" "school_level" NOT NULL,
	"enrolment" integer NOT NULL,
	"avg_daily_portions" integer NOT NULL,
	"recovery_setup" "recovery_setup" DEFAULT 'none' NOT NULL,
	"baseline_start" date,
	"baseline_end" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_enrolment_positive" CHECK ("schools"."enrolment" > 0),
	CONSTRAINT "schools_portions_positive" CHECK ("schools"."avg_daily_portions" > 0),
	CONSTRAINT "schools_baseline_order" CHECK ("schools"."baseline_start" IS NULL OR "schools"."baseline_end" IS NULL OR "schools"."baseline_end" >= "schools"."baseline_start")
);
--> statement-breakpoint
CREATE TABLE "waste_audits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"audit_date" date NOT NULL,
	"pre_g" integer NOT NULL,
	"post_g" integer NOT NULL,
	"post_staple_g" integer,
	"post_veg_g" integer,
	"post_protein_g" integer,
	"post_other_g" integer,
	"input_g" integer,
	"pathway" "pathway" NOT NULL,
	"enrolment_snapshot" integer NOT NULL,
	"portions_snapshot" integer NOT NULL,
	"notes" text,
	"created_by" text NOT NULL,
	"updated_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "waste_audits_school_day_uq" UNIQUE("school_id","audit_date"),
	CONSTRAINT "waste_audits_pre_range" CHECK ("waste_audits"."pre_g" BETWEEN 0 AND 500000),
	CONSTRAINT "waste_audits_post_range" CHECK ("waste_audits"."post_g" BETWEEN 0 AND 500000),
	CONSTRAINT "waste_audits_split_nonneg" CHECK (coalesce("waste_audits"."post_staple_g",0) >= 0 AND coalesce("waste_audits"."post_veg_g",0) >= 0 AND coalesce("waste_audits"."post_protein_g",0) >= 0 AND coalesce("waste_audits"."post_other_g",0) >= 0),
	CONSTRAINT "waste_audits_split_le_post" CHECK (coalesce("waste_audits"."post_staple_g",0) + coalesce("waste_audits"."post_veg_g",0) + coalesce("waste_audits"."post_protein_g",0) + coalesce("waste_audits"."post_other_g",0) <= "waste_audits"."post_g"),
	CONSTRAINT "waste_audits_input_nonneg" CHECK ("waste_audits"."input_g" IS NULL OR "waste_audits"."input_g" >= 0),
	CONSTRAINT "waste_audits_enrolment_positive" CHECK ("waste_audits"."enrolment_snapshot" > 0),
	CONSTRAINT "waste_audits_portions_positive" CHECK ("waste_audits"."portions_snapshot" > 0)
);
--> statement-breakpoint
ALTER TABLE "diversion_logs" ADD CONSTRAINT "diversion_logs_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exports_log" ADD CONSTRAINT "exports_log_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schools" ADD CONSTRAINT "schools_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "waste_audits" ADD CONSTRAINT "waste_audits_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_entity_idx" ON "audit_events" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "diversion_school_idx" ON "diversion_logs" USING btree ("school_id","period_start");--> statement-breakpoint
CREATE INDEX "memberships_email_idx" ON "memberships" USING btree ("email");--> statement-breakpoint
CREATE INDEX "schools_cohort_idx" ON "schools" USING btree ("cohort_id");