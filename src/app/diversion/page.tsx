import Link from "next/link";
import { redirect } from "next/navigation";
import { DiversionForm } from "@/components/diversion-form";
import { PhoneShell } from "@/components/shells";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { addDays } from "@/domain/calendar";
import { fmtDateShort, fmtKgFromG, fmtPct, fmtRm } from "@/domain/format";
import { compostYield, netMarginSen } from "@/domain/economics";
import { todayInMalaysia } from "@/schemas/common";
import { param, phoneContext } from "@/server/context";
import { divertedFromAudits, listDiversion } from "@/server/services/other";

export const metadata = { title: "Compost & diversion" };

const SETUP = { none: "no recovery set up", leased_composter: "leased aerobic composter", drum: "garden drum", bsfl: "BSFL unit" };

export default async function DiversionPage({ searchParams }: PageProps<"/diversion">) {
  const sp = await searchParams;
  const ctx = await phoneContext(param(sp.school));
  if (!ctx.school) redirect("/");
  const { session, school, perms } = ctx;

  const logs = await listDiversion(session, school.id);
  const to = todayInMalaysia();
  const from = logs[0] ? addDays(logs[0].periodEnd, 1) : addDays(to, -29);
  const divertedG = await divertedFromAudits(session, school.id, from <= to ? from : to, to);

  return (
    <PhoneShell title="Compost & diversion" subtitle={`${school.name} · ${SETUP[school.recoverySetup]}`} tab="compost">
      {param(sp.saved) && <div className="alert-ok">Period saved.</div>}
      <Link href="/sop/recovery?from=compost" className="text-sm font-semibold">
        New to this? Compost or BSFL: how to choose and start ›
      </Link>
      {perms.canLog ? (
        <DiversionForm
          d={{
            schoolId: school.id,
            from: from <= to ? from : to,
            to,
            divertedKgFromAudits: divertedG / 1000,
            method: school.recoverySetup === "bsfl" ? "bsfl" : "aerobic_compost",
            defaultCostRm:
              school.recoverySetup === "leased_composter"
                ? String(DEFAULT_CONSTANTS.composterLeaseSenPerMonth / 100)
                : "0",
          }}
        />
      ) : (
        <p className="hint">Programme leads can view compost logs but not add them.</p>
      )}

      {logs.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[15px] font-semibold">Past periods</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {logs.map((l) => {
              const net = netMarginSen(l.soldG, l.priceSenPerKg, l.operatingCostSen);
              return (
                <li key={l.id} className="px-4 py-3 text-sm">
                  <div className="font-semibold">
                    {fmtDateShort(l.periodStart)} – {fmtDateShort(l.periodEnd)}
                  </div>
                  <div className="text-xs text-muted-2">
                    {fmtKgFromG(l.divertedG)} kg in → {fmtKgFromG(l.outputG)} kg out (
                    {fmtPct(compostYield(l.outputG, l.divertedG))}) · net{" "}
                    <span className={net < 0 ? "text-bad" : "text-brand"}>
                      {net < 0 ? "−" : ""}
                      {fmtRm(Math.abs(net))}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </PhoneShell>
  );
}
