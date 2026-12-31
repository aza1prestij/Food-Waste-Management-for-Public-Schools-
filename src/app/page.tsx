import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusIcon } from "@/components/icons";
import { SchoolSwitcher } from "@/components/school-switcher";
import { PhoneShell } from "@/components/shells";
import { Progress } from "@/components/ui";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { fmtDateLong, fmtDateShort, fmtInt, fmtKgFromG, fmtNumber, fmtPct, fmtRm } from "@/domain/format";
import { shareOfTarget } from "@/domain/kpi";
import { todayInMalaysia } from "@/schemas/common";
import { phoneContext } from "@/server/context";
import { getAudit, lastAudit } from "@/server/services/audits";
import { getCohort, resolvePeriod, ROLE_LABEL, schoolDashboard } from "@/server/services/dashboard";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const ctx = await phoneContext();
  const { session } = ctx;
  if (session.role === "lead" && session.schoolIds.length === 0) redirect("/dashboard");
  if (!ctx.school) redirect("/sop");
  const { school, schools, perms } = ctx;

  const today = todayInMalaysia();
  const [cohort, period, todays, last] = await Promise.all([
    getCohort(session),
    resolvePeriod(session, "term"),
    getAudit(session, school.id, today),
    lastAudit(session, school.id),
  ]);
  const { stats } = await schoolDashboard(session, school.id, period);
  const s = stats.summary;
  const c = DEFAULT_CONSTANTS;
  const role = session.schoolRoles.get(school.id) ?? session.role;

  return (
    <PhoneShell
      eyebrow={`${ROLE_LABEL[role]} · ${cohort.name}`}
      title={school.name}
      tab="home"
      headerRight={<SchoolSwitcher schools={schools} currentId={school.id} next="/" />}
    >
      {perms.canLog && (
        <Link
          href="/log"
          className="flex items-center justify-between rounded-2xl bg-brand p-5 text-white no-underline hover:text-white"
        >
          <div>
            <div className="text-[13px] opacity-85">{fmtDateLong(today)}</div>
            <div className="mt-1 font-display text-[22px] font-semibold">
              {todays ? "Today is logged" : "Log today's weights"}
            </div>
            <div className="mt-1.5 text-[13px] opacity-90">
              {todays
                ? `${fmtKgFromG(todays.preG + todays.postG)} kg total · tap to check or edit`
                : "Not logged yet · takes about 1 min"}
            </div>
          </div>
          <PlusIcon size={28} />
        </Link>
      )}

      {s.operatingDays === 0 ? (
        <>
          <section className="card">
            <h2 className="text-[15px] font-semibold">No audits yet</h2>
            <p className="hint mt-2">
              Log one day after lunch service to see your first result. It takes about a minute.
            </p>
            <Link href="/sop" className="mt-3 inline-block text-sm font-semibold">
              How to weigh first →
            </Link>
          </section>
          <section className="card">
            <Progress value={0} label="Building your baseline" right={`0 of ${c.ownBaselineMinDays} days`} />
            <p className="hint mt-3">
              Until you have {c.ownBaselineMinDays} days, results compare with the Hulu Selangor reference of{" "}
              <strong>{c.baselineGPerStudentDay} g per student per day</strong>. After that, your own baseline takes over.
            </p>
          </section>
          <div className="alert-ok">
            Check your school details before you start: enrolment <strong>{fmtInt(school.enrolment)}</strong>, portions{" "}
            <strong>{fmtInt(school.avgDailyPortions)}</strong>.{" "}
            {perms.canEditProfile && <Link href={`/schools/${school.id}/profile`}>Edit</Link>}
          </div>
        </>
      ) : (
        <>
          <section className="card">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold">This term vs baseline</h2>
              <span className="text-xs text-muted">{s.operatingDays} audit days</span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="num text-[40px] leading-none">{fmtNumber(s.gPerStudentDay)}</span>
              <span className="text-sm text-muted-2">g / student / day</span>
            </div>
            <div className="mt-1 text-[13px] font-semibold text-brand">
              {stats.reduction === null
                ? "—"
                : stats.reduction >= 0
                  ? `${fmtPct(stats.reduction)} below`
                  : `${fmtPct(-stats.reduction)} above`}{" "}
              {stats.baseline.source === "own" ? "your baseline" : "the reference"}{" "}
              {fmtNumber(stats.baseline.gPerStudentDay)} g
            </div>
            <div className="mt-3.5">
              <Progress
                value={shareOfTarget(stats.reduction, c.kpiPlateWasteReduction)}
                label={`Progress to ${fmtPct(c.kpiPlateWasteReduction, 0)} total food waste cut`}
              />
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3">
            <div className="tile">
              <div className="text-[13px] text-muted-2">Last logged</div>
              <div className="mt-1 font-semibold">{last ? fmtDateShort(last.auditDate) : "—"}</div>
              <div className="text-[13px] text-muted-2">
                {last ? `${fmtKgFromG(last.preG + last.postG)} kg total` : ""}
              </div>
            </div>
            <div className="tile">
              <div className="text-[13px] text-muted-2">Food value lost (term)</div>
              <div className="mt-1 font-semibold">{fmtRm(s.rmLossSen)}</div>
              <div className="text-[13px] text-muted-2">{s.avoidableDays ? `avoidable part known on ${s.avoidableDays} of ${s.operatingDays} days` : `at ${fmtRm(c.valuePerKgSen)} / kg`}</div>
            </div>
            <div className="tile">
              <div className="text-[13px] text-muted-2">Diverted to compost</div>
              <div className="mt-1 font-semibold">{fmtPct(s.diversionRate, 0)}</div>
              <div className="text-[13px] text-muted-2">{fmtKgFromG(s.divertedG)} kg this term</div>
            </div>
            <div className="tile">
              <div className="text-[13px] text-muted-2">Days logged</div>
              <div className="mt-1 font-semibold">
                {s.operatingDays} of {stats.expectedDays}
              </div>
              <div className="text-[13px] text-muted-2">school days</div>
            </div>
          </div>

          <Link href={`/schools/${school.id}`} className="py-3 text-sm font-semibold">
            Open full school dashboard →
          </Link>
        </>
      )}
    </PhoneShell>
  );
}
