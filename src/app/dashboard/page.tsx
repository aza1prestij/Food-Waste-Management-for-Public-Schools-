import Link from "next/link";
import { notFound } from "next/navigation";
import { DesktopShell } from "@/components/shells";
import { ModelledNote, PeriodPicker, Stat } from "@/components/ui";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { fmtNumber, fmtPct, fmtRm } from "@/domain/format";
import { requireSession } from "@/server/auth";
import { param } from "@/server/context";
import { cohortDashboard, resolvePeriod } from "@/server/services/dashboard";

export const metadata = { title: "Cohort dashboard" };

export default async function CohortPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const session = await requireSession();
  if (session.role !== "lead") notFound();
  const period = await resolvePeriod(session, param(sp.period));
  const d = await cohortDashboard(session, period);
  const c = DEFAULT_CONSTANTS;
  const s = d.summary;
  const maxBar = 0.3;
  // summarise() annualises per school-day; scale to the schools that logged to get a cohort total.
  const reporting = d.schools.filter((x) => x.summary.operatingDays > 0).length;
  const cohortCo2eYear = s.co2eTPerYear === null ? null : s.co2eTPerYear * reporting;

  return (
    <DesktopShell active="cohort" isLead>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-2">Programme lead · {d.cohort.district}</p>
          <h1 className="font-display text-3xl font-semibold">
            {d.cohort.name}: {d.schools.length} schools
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodPicker current={period.key} base="/dashboard" />
          <Link href="/export?scope=cohort" className="btn-sm">
            Export FWI dataset
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Cohort g / student / day" value={fmtNumber(s.gPerStudentDay)} note="Σ grams ÷ Σ enrolment-days" />
        <Stat label="FWI index" value={fmtNumber(d.fwi)} note="Reference = 100 · target 50 by 2030" />
        <Stat label={`Food value lost (${period.label.toLowerCase()})`} value={fmtRm(s.rmLossSen, 0)} note={s.avoidableDays ? `${fmtRm(c.valuePerAvoidableKgSen)} / kg avoidable, or ${fmtRm(c.valuePerKgSen)} / kg if not separated` : `at ${fmtRm(c.valuePerKgSen)} / kg`} />
        <Stat label="Logging completeness" value={fmtPct(d.completeness, 0)} note="Pilot goal ≥ 80% of school days" />
      </div>

      <section className="card mt-4 overflow-x-auto">
        <h2 className="text-[15px] font-semibold">Schools vs {fmtPct(c.kpiPlateWasteReduction, 0)} cut in total food waste</h2>
        <table className="mt-3 w-full min-w-[760px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">School</th>
              <th className="font-medium">Level</th>
              <th className="font-medium">Days logged</th>
              <th className="font-medium">g / student</th>
              <th className="w-48 font-medium">Reduction vs baseline</th>
              <th className="font-medium">Diverted</th>
              <th className="font-medium">RM lost</th>
              <th className="font-medium">Flags</th>
            </tr>
          </thead>
          <tbody>
            {d.schools.map((x) => {
              const flags: string[] = [];
              if (x.expectedDays && x.summary.operatingDays / x.expectedDays < 0.8) flags.push("Low logging");
              if (x.summary.gPerStudentDay !== null && x.summary.gPerStudentDay > c.baselineGPerStudentDay * 3)
                flags.push("Check units");
              const red = x.reduction ?? 0;
              return (
                <tr key={x.school.id} className="border-b border-line last:border-0">
                  <td className="py-2.5">
                    <Link href={`/schools/${x.school.id}`} className="font-semibold">
                      {x.school.name}
                    </Link>
                  </td>
                  <td className="capitalize">{x.school.level}</td>
                  <td>
                    {x.summary.operatingDays}/{x.expectedDays}
                  </td>
                  <td className="tabular-nums">{fmtNumber(x.summary.gPerStudentDay)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="relative h-2.5 flex-1 rounded-full bg-track">
                        <div
                          className={`h-full rounded-full ${red >= c.kpiPlateWasteReduction ? "bg-brand" : "bg-[#7FB89A]"}`}
                          style={{ width: `${Math.max(0, Math.min(1, red / maxBar)) * 100}%` }}
                        />
                        <div
                          className="absolute top-[-3px] h-4 w-0.5 bg-warn"
                          style={{ left: `${(c.kpiPlateWasteReduction / maxBar) * 100}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      <span className="w-12 text-right tabular-nums">{fmtPct(x.reduction)}</span>
                    </div>
                  </td>
                  <td>{fmtPct(x.summary.diversionRate, 0)}</td>
                  <td>{fmtRm(x.summary.rmLossSen, 0)}</td>
                  <td>
                    {flags.map((f) => (
                      <span key={f} className="mr-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn-ink">
                        {f}
                      </span>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">
          Bar scale 0–30% reduction; the orange mark is the {fmtPct(c.kpiPlateWasteReduction, 0)} target. Schools with
          fewer than {c.ownBaselineMinDays} days in their own baseline period compare with the {c.baselineGPerStudentDay} g
          reference.
        </p>
      </section>

      <section className="mt-4 rounded-2xl border border-model/30 bg-model-soft p-[18px]">
        <h2 className="text-[15px] font-semibold">
          Modelled · theoretical <span className="text-xs font-normal text-model">cohort CH₄ potential from landfilled kg</span>
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat tone="model" label={`CH₄ potential (${period.label.toLowerCase()})`} value={fmtNumber(s.ch4M3, 1)} unit="m³" />
          <Stat tone="model" label={`CO₂e annualised (${reporting} schools, ${c.schoolDaysPerYear} d)`} value={fmtNumber(cohortCo2eYear, 1)} unit="t" />
          <Stat tone="model" label="CH₄ avoided" value={fmtNumber(s.ch4AvoidedM3, 1)} unit="m³" />
        </div>
        <div className="mt-3">
          <ModelledNote />
        </div>
      </section>
    </DesktopShell>
  );
}
