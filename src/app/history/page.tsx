import Link from "next/link";
import { redirect } from "next/navigation";
import { PhoneShell } from "@/components/shells";
import { PeriodPicker } from "@/components/ui";
import { operatingDays } from "@/domain/calendar";
import { dayOfMonth, fmtKgFromG, fmtNumber, weekdayShort } from "@/domain/format";
import { perCapitaG } from "@/domain/metrics";
import { todayInMalaysia } from "@/schemas/common";
import { param, phoneContext } from "@/server/context";
import { resolvePeriod, schoolDashboard } from "@/server/services/dashboard";

export const metadata = { title: "Audit history" };

const PATH = { landfill: "Landfill", aerobic_compost: "Compost", bsfl: "BSFL", other: "Other" };

export default async function HistoryPage({ searchParams }: PageProps<"/history">) {
  const sp = await searchParams;
  const ctx = await phoneContext(param(sp.school));
  if (!ctx.school) redirect("/");
  const { session, school, perms } = ctx;
  const period = await resolvePeriod(session, param(sp.period));
  const { stats, audits } = await schoolDashboard(session, school.id, period);
  const today = todayInMalaysia();

  const byDate = new Map(audits.map((a) => [a.auditDate, a]));
  const firstDay = period.key === "all" ? (audits[0]?.auditDate ?? today) : period.from;
  const days = (firstDay <= today ? operatingDays(firstDay, today, school.state) : []).reverse();

  return (
    <PhoneShell title="Audit history" subtitle={`${school.name} · ${period.label}`} tab="history">
      <PeriodPicker current={period.key} base="/history" />
      <div className="grid grid-cols-3 gap-2">
        <div className="tile p-3">
          <div className="text-xs text-muted-2">Avg / day</div>
          <div className="font-semibold">{fmtNumber(stats.summary.kgPerDay)} kg</div>
        </div>
        <div className="tile p-3">
          <div className="text-xs text-muted-2">g / student</div>
          <div className="font-semibold">{fmtNumber(stats.summary.gPerStudentDay)}</div>
        </div>
        <div className="tile p-3">
          <div className="text-xs text-muted-2">Days logged</div>
          <div className="font-semibold">
            {stats.summary.operatingDays} / {stats.expectedDays}
          </div>
        </div>
      </div>

      <ol className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-white">
        {days.length === 0 && <li className="p-4 text-sm text-muted">No school days in this period.</li>}
        {days.map((d) => {
          const a = byDate.get(d);
          const href = `/log?school=${school.id}&date=${d}`;
          return (
            <li key={d} className="flex items-center gap-3 px-4 py-3">
              <div className="w-10 text-center">
                <div className="text-[11px] text-muted">{weekdayShort(d)}</div>
                <div className="num text-lg leading-tight">{dayOfMonth(d)}</div>
              </div>
              {a ? (
                <Link href={perms.canLog ? href : `/log/result?school=${school.id}&date=${d}`} className="flex-1 text-ink no-underline">
                  <div className="text-sm">
                    <strong>{fmtKgFromG(a.preG + a.postG)} kg</strong>
                    <span className="text-muted-2">
                      {" "}
                      · {fmtNumber(perCapitaG(a.preG + a.postG, a.enrolmentSnapshot))} g/student
                    </span>
                  </div>
                  <div className="text-xs text-muted">
                    Pre-consumer (kitchen) {fmtKgFromG(a.preG)} · Post-consumer (plate) {fmtKgFromG(a.postG)}{a.avoidableG === null ? "" : ` · Avoidable ${fmtKgFromG(a.avoidableG)}`} · {PATH[a.pathway]}
                  </div>
                </Link>
              ) : (
                <div className="flex flex-1 items-center justify-between">
                  <span className="text-sm text-muted">Not logged</span>
                  {perms.canLog && (
                    <Link href={href} className="text-[13px] font-semibold">
                      Add from paper
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="hint">Public and school holidays aren&apos;t marked yet, so a holiday shows as &ldquo;Not logged&rdquo;.</p>
    </PhoneShell>
  );
}
