import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon } from "@/components/icons";
import { PhoneShell } from "@/components/shells";
import { ModelledNote } from "@/components/ui";
import { isDiverted, summarise } from "@/domain/audit";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { fmtDateShort, fmtKgFromG, fmtNumber, fmtPct, fmtRm } from "@/domain/format";
import { kpiProgress } from "@/domain/kpi";
import { methanePotentialM3 } from "@/domain/methane";
import { co2eTonnes } from "@/domain/methane";
import { isoDate } from "@/schemas/common";
import { param, phoneContext } from "@/server/context";
import { getAudit, toRecord } from "@/server/services/audits";

export const metadata = { title: "Audit saved" };

const PATH_LABEL = { landfill: "to landfill bin", aerobic_compost: "to compost", bsfl: "to BSFL", other: "to other" };

export default async function ResultPage({ searchParams }: PageProps<"/log/result">) {
  const sp = await searchParams;
  const ctx = await phoneContext(param(sp.school));
  const date = isoDate.safeParse(param(sp.date));
  if (!ctx.school || !date.success) notFound();
  const audit = await getAudit(ctx.session, ctx.school.id, date.data);
  if (!audit) notFound();

  const c = DEFAULT_CONSTANTS;
  const s = summarise([toRecord(audit)]);
  const total = audit.preG + audit.postG;
  const vsRef = s.gPerStudentDay === null ? null : kpiProgress(s.gPerStudentDay, c.baselineGPerStudentDay);
  const landfillM3 = methanePotentialM3(total);

  return (
    <PhoneShell
      title="Audit saved"
      subtitle={`${ctx.school.name} · ${fmtDateShort(audit.auditDate)} · ${fmtKgFromG(total)} kg ${PATH_LABEL[audit.pathway]}`}
      back="/"
      tab="log"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-brand">
        <CheckIcon size={18} /> Saved
      </div>

      <section className="card">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">Measured today</h2>
          <span className="text-xs text-muted">direct weighing</span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="num text-[40px] leading-none">{fmtNumber(s.gPerStudentDay)}</span>
          <span className="text-sm text-muted-2">g / student</span>
        </div>
        <div className="mt-1 text-[13px] font-semibold text-brand">
          {vsRef === null ? "—" : vsRef >= 0 ? `${fmtPct(vsRef, 0)} below` : `${fmtPct(-vsRef, 0)} above`} reference (
          {c.baselineGPerStudentDay} g)
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div>
            <div className="text-xs text-muted">Per portion</div>
            <div className="font-semibold">{fmtNumber(s.gPerPortionDay)} g</div>
            <div className="text-xs text-muted">ref {c.baselineGPerPortionDay} g</div>
          </div>
          <div>
            <div className="text-xs text-muted">Share of food wasted</div>
            <div className="font-semibold">{fmtPct(s.inputLoss)}</div>
            <div className="text-xs text-muted">{s.inputLoss === null ? "food prepared not entered" : `ref ${fmtPct(c.baselineInputLoss)}`}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Food value</div>
            <div className="font-semibold">{fmtRm(s.rmLossSen)}</div>
            <div className="text-xs text-muted">{s.avoidableDays ? `avoidable, at ${fmtRm(c.valuePerAvoidableKgSen)}/kg` : `all waste, at ${fmtRm(c.valuePerKgSen)}/kg`}</div>
          </div>
        </div>
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <div className="bg-brand" style={{ width: `${(s.preShare ?? 0) * 100}%` }} />
          <div className="bg-[#7FB89A]" style={{ width: `${(1 - (s.preShare ?? 0)) * 100}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted-2">
          <span>
            Pre-consumer (kitchen)<br />
            {fmtKgFromG(audit.preG)} kg · {fmtPct(s.preShare, 0)}
          </span>
          <span className="text-right">
            Post-consumer (plate)<br />
            {fmtKgFromG(audit.postG)} kg · {fmtPct(s.preShare === null ? null : 1 - s.preShare, 0)}
          </span>
        </div>
        <p className="mt-3 text-[13px] text-muted-2">
          {audit.avoidableG === null ? (
            <>Avoidable waste wasn&apos;t weighed separately, so the ringgit value is an average over all waste.</>
          ) : (
            <>
              <strong>Avoidable waste:</strong> {fmtKgFromG(audit.avoidableG)} kg · {fmtPct(s.avoidableShare, 0)} of total food waste ·{" "}
              unavoidable {fmtKgFromG(s.unavoidableG)} kg
            </>
          )}
        </p>
      </section>

      <section className="rounded-2xl border border-model/30 bg-model-soft p-[18px]">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">Modelled estimate</h2>
          <span className="text-xs text-model">theoretical</span>
        </div>
        {audit.pathway === "landfill" ? (
          <>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="num text-[32px] leading-none">{fmtNumber(s.ch4M3, 2)}</span>
              <span className="text-sm text-muted-2">m³ methane potential</span>
            </div>
            <div className="mt-1 text-[13px] text-muted-2">
              ≈ {fmtNumber(s.co2eT * 1000)} kg CO₂e if landfilled (GWP {c.gwpCh4})
            </div>
          </>
        ) : (
          <div className="mt-3 flex items-baseline gap-2">
            <span className="num text-[32px] leading-none">{fmtNumber(isDiverted(audit.pathway) ? s.ch4AvoidedM3 : 0, 2)}</span>
            <span className="text-sm text-muted-2">m³ methane potential avoided</span>
          </div>
        )}
        <div className="mt-3">
          <ModelledNote />
        </div>
        {audit.pathway === "landfill" && (
          <p className="mt-3 text-[13px] text-muted-2">
            <strong>Tip:</strong> composting today&apos;s {fmtKgFromG(total)} kg would avoid{" "}
            {fmtNumber(landfillM3, 2)} m³ (≈ {fmtNumber(co2eTonnes(landfillM3) * 1000)} kg CO₂e).
          </p>
        )}
      </section>

      <div className="mt-auto grid grid-cols-3 gap-2">
        <Link href="/diversion" className="btn-secondary px-2 text-sm">
          Log compost
        </Link>
        <Link href={`/log?school=${ctx.school.id}&date=${audit.auditDate}`} className="btn-secondary px-2 text-sm">
          Edit entry
        </Link>
        <Link href="/" className="btn px-2 text-sm">
          Done
        </Link>
      </div>
    </PhoneShell>
  );
}
