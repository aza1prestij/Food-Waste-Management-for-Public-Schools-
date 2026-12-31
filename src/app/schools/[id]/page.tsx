import Link from "next/link";
import { notFound } from "next/navigation";
import { DesktopShell } from "@/components/shells";
import { TrendChart } from "@/components/trend-chart";
import { ModelledNote, PeriodPicker, Progress, Stat } from "@/components/ui";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { fmtInt, fmtKgFromG, fmtNumber, fmtPct, fmtRm } from "@/domain/format";
import { shareOfTarget } from "@/domain/kpi";
import { uuid } from "@/schemas/common";
import { schoolPermissions } from "@/server/access";
import { requireSession } from "@/server/auth";
import { param } from "@/server/context";
import { AppError } from "@/server/errors";
import { getCohort, resolvePeriod, schoolDashboard } from "@/server/services/dashboard";

export const metadata = { title: "School dashboard" };

const LEVEL = { primary: "Primary", secondary: "Secondary" };
const SETUP = { none: "No recovery", leased_composter: "Leased composter", drum: "Garden drum", bsfl: "BSFL" };

export default async function SchoolDashboardPage({ params, searchParams }: PageProps<"/schools/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();
  const session = await requireSession();
  const period = await resolvePeriod(session, param(sp.period));
  let data;
  try {
    data = await schoolDashboard(session, id, period);
  } catch (err) {
    if (err instanceof AppError && err.kind === "not_found") notFound();
    throw err;
  }
  const { stats, trend } = data;
  const { school, summary: s } = stats;
  const cohort = await getCohort(session);
  const perms = schoolPermissions(session, id);
  const c = DEFAULT_CONSTANTS;

  return (
    <DesktopShell
      active="schools"
      isLead={session.role === "lead"}
      crumbs={[{ label: cohort.name, href: session.role === "lead" ? "/dashboard" : undefined }, { label: "Schools", href: "/schools" }]}
    >
      {param(sp.saved) && <div className="alert-ok mb-4">Profile saved. Past audits keep the values used on their day.</div>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">{school.name}</h1>
          <p className="mt-1 text-sm text-muted-2">
            {LEVEL[school.level]} · Enrolment {fmtInt(school.enrolment)} · Act 672:{" "}
            {school.act672 ? "mandatory" : "voluntary"} ({school.state}) · {SETUP[school.recoverySetup]}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodPicker current={period.key} base={`/schools/${id}`} />
          {perms.canEditProfile && (
            <Link href={`/schools/${id}/profile`} className="btn-sm-secondary">
              Edit profile
            </Link>
          )}
          {perms.canExport && (
            <Link href={`/export?scope=${id}`} className="btn-sm">
              Export
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="g / student / day"
          value={fmtNumber(s.gPerStudentDay)}
          note={`${stats.baseline.source === "own" ? "Own baseline" : "Reference"} ${fmtNumber(stats.baseline.gPerStudentDay)} · ${stats.reduction === null ? "—" : `${stats.reduction >= 0 ? "−" : "+"}${fmtPct(Math.abs(stats.reduction))}`}`}
        />
        <Stat label="g / portion / day" value={fmtNumber(s.gPerPortionDay)} note={`Reference ${c.baselineGPerPortionDay}`} />
        <Stat
          label={`Food value lost (${period.label.toLowerCase()})`}
          value={fmtRm(s.rmLossSen)}
          note={s.rmLossAnnualisedSen === null ? undefined : `≈ ${fmtRm(s.rmLossAnnualisedSen, 0)} / yr at this rate`}
        />
        <Stat label="Diverted from landfill" value={fmtPct(s.diversionRate, 0)} note={`${fmtKgFromG(s.divertedG)} kg composted or BSFL`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="mb-3 text-[15px] font-semibold">g / student / day, by week</h2>
          <TrendChart weeks={trend} baseline={stats.baseline.gPerStudentDay} />
        </section>
        <div className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold">Targets</h2>
            <Progress
              value={shareOfTarget(stats.reduction, c.kpiPlateWasteReduction)}
              label={`${fmtPct(c.kpiPlateWasteReduction, 0)} total food waste cut (2 terms)`}
              right={`${fmtPct(stats.reduction)} of ${fmtPct(c.kpiPlateWasteReduction, 0)}`}
            />
            <Progress
              value={shareOfTarget(stats.reduction, c.sdg123Reduction2030)}
              label="SDG 12.3: halve by 2030"
              right={`${fmtPct(stats.reduction)} of ${fmtPct(c.sdg123Reduction2030, 0)}`}
            />
            <Progress
              value={shareOfTarget(stats.avoidableReduction, c.kpiPlateWasteReduction)}
              label={`${fmtPct(c.kpiPlateWasteReduction, 0)} avoidable waste cut`}
              right={`${fmtPct(stats.avoidableReduction)} of ${fmtPct(c.kpiPlateWasteReduction, 0)}`}
            />
            <p className="text-xs text-muted">
              {s.avoidableDays
                ? `Avoidable waste: ${fmtNumber(s.avoidableGPerStudentDay)} g / student, ${fmtPct(s.avoidableShare, 0)} of total food waste, from ${s.avoidableDays} of ${s.operatingDays} days.`
                : "Avoidable waste hasn't been weighed separately in this period."}
              {stats.avoidableReduction === null &&
                ` The avoidable waste target needs ${c.ownBaselineMinDays} days with avoidable waste weighed in this school's own baseline period (${stats.avoidableBaselineDays} so far).`}
            </p>
            <p className="text-xs text-muted-2">FWI index {fmtNumber(stats.fwi)} (baseline = 100)</p>
            {stats.baseline.source === "reference" && (
              <p className="text-xs text-muted">
                Using the Hulu Selangor reference until this school has {c.ownBaselineMinDays} days in its own baseline
                period ({stats.ownBaselineDays} so far).
              </p>
            )}
          </section>
          <section className="card">
            <h2 className="text-[15px] font-semibold">Post-consumer (plate) waste by type</h2>
            {s.composition ? (
              <>
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  {(
                    [
                      ["Staple (rice)", s.composition.staple],
                      ["Vegetable", s.composition.veg],
                      ["Protein", s.composition.protein],
                      ["Other", s.composition.other],
                    ] as const
                  ).map(([k, v]) => (
                    <li key={k}>
                      <Progress value={v} label={k} />
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted">
                  From {s.composition.daysWithSplit} of {s.operatingDays} days with a split
                </p>
              </>
            ) : (
              <p className="hint mt-2">No days with this split yet.</p>
            )}
          </section>
        </div>
      </div>

      <section className="mt-4 rounded-2xl border border-model/30 bg-model-soft p-[18px]">
        <h2 className="text-[15px] font-semibold">
          Modelled estimate <span className="text-xs font-normal text-model">· theoretical</span>
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat tone="model" label={`CH₄ potential (${period.label.toLowerCase()})`} value={fmtNumber(s.ch4M3, 2)} unit="m³" />
          <Stat tone="model" label={`CO₂e annualised (${c.schoolDaysPerYear} d)`} value={fmtNumber(s.co2eTPerYear, 2)} unit="t" />
          <Stat tone="model" label="CH₄ avoided by compost / BSFL" value={fmtNumber(s.ch4AvoidedM3, 2)} unit="m³" />
        </div>
        <div className="mt-3">
          <ModelledNote />
        </div>
      </section>
      <p className="mt-4 text-xs text-muted">
        {s.operatingDays} of {stats.expectedDays} school days logged · {period.label}
      </p>
    </DesktopShell>
  );
}
