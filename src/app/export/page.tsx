import { notFound } from "next/navigation";
import { DesktopShell } from "@/components/shells";
import { CONSTANTS_VERSION } from "@/domain/constants";
import { fmtDate } from "@/domain/format";
import { todayInMalaysia } from "@/schemas/common";
import { listVisibleSchools, schoolPermissions } from "@/server/access";
import { requireSession } from "@/server/auth";
import { param } from "@/server/context";
import { getCohort } from "@/server/services/dashboard";
import { EXPORT_COLUMNS, MODELLED_COLUMNS, recentExports } from "@/server/services/other";

export const metadata = { title: "Export" };

export default async function ExportPage({ searchParams }: PageProps<"/export">) {
  const sp = await searchParams;
  const session = await requireSession();
  const visible = await listVisibleSchools(session);
  const exportable = visible.filter((s) => schoolPermissions(session, s.id).canExport);
  if (!exportable.length) notFound();
  const isLead = session.role === "lead";
  const [cohort, recent] = await Promise.all([getCohort(session), recentExports(session, session.schoolIds)]);
  const wanted = param(sp.scope);
  const scope = wanted === "cohort" && isLead ? "cohort" : (exportable.find((s) => s.id === wanted)?.id ?? (isLead ? "cohort" : exportable[0]!.id));

  return (
    <DesktopShell active="export" isLead={isLead}>
      <h1 className="font-display text-3xl font-semibold">Export dataset</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-2">
        One row per school per period, aligned to UNEP Food Waste Index Level 2 for SDG 12.3.1(b) reporting.
      </p>

      <form action="/export/download" method="get" className="card mt-6 grid max-w-3xl gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="scope" className="label">
            Scope
          </label>
          <select id="scope" name="scope" defaultValue={scope} className="input">
            {isLead && <option value="cohort">Whole cohort ({visible.length} schools)</option>}
            {exportable.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="from" className="label">
            From
          </label>
          <input id="from" name="from" type="date" defaultValue={cohort.startDate} className="input" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="to" className="label">
            To
          </label>
          <input id="to" name="to" type="date" defaultValue={todayInMalaysia()} className="input" required />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="label mb-2">Format</legend>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="format" value="csv" defaultChecked className="accent-brand" /> CSV (Excel)
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="format" value="json" className="accent-brand" /> JSON
            </label>
          </div>
        </fieldset>
        <p className="text-xs text-muted sm:col-span-2">
          Constants version <strong>{CONSTANTS_VERSION}</strong>. Schools with fewer than 10 audit days are flagged in
          method_notes.
        </p>
        <button className="btn sm:col-span-2 sm:justify-self-start">Download</button>
      </form>

      <section className="mt-6 max-w-3xl">
        <h2 className="text-[15px] font-semibold">Columns included</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXPORT_COLUMNS.map((c) => (
            <code
              key={c}
              className={`rounded-md px-2 py-0.5 text-xs ${MODELLED_COLUMNS.has(c) ? "bg-model-soft text-model" : "bg-white text-muted-2 ring-1 ring-line"}`}
            >
              {c}
            </code>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Orange columns are modelled (theoretical) values. All others come from direct weighing.</p>
      </section>

      {recent.length > 0 && (
        <section className="card mt-6 max-w-3xl overflow-x-auto">
          <h2 className="text-[15px] font-semibold">Recent exports</h2>
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1.5 font-medium">When</th>
                <th className="font-medium">By</th>
                <th className="font-medium">Scope</th>
                <th className="font-medium">Period</th>
                <th className="font-medium">Format</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="py-1.5">{r.at.toISOString().slice(0, 16).replace("T", " ")} UTC</td>
                  <td>{r.actor}</td>
                  <td>{r.scopeLabel}</td>
                  <td>
                    {fmtDate(r.periodStart)} – {fmtDate(r.periodEnd)}
                  </td>
                  <td className="uppercase">{r.format}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </DesktopShell>
  );
}
