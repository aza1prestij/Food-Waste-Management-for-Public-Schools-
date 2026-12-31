import { notFound, redirect } from "next/navigation";
import { LogForm } from "@/components/log-form";
import { PhoneShell } from "@/components/shells";
import { fmtDate } from "@/domain/format";
import { gramsToKg } from "@/domain/units";
import { isoDate, todayInMalaysia } from "@/schemas/common";
import { param, phoneContext } from "@/server/context";
import { auditVersion, getAudit } from "@/server/services/audits";

export const metadata = { title: "Log daily audit" };

const kg = (g: number | null) => (g === null ? "" : String(gramsToKg(g)));

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const sp = await searchParams;
  const ctx = await phoneContext(param(sp.school));
  if (!ctx.school) redirect("/");
  if (!ctx.perms.canLog) notFound();
  const { session, school } = ctx;

  const today = todayInMalaysia();
  const requested = isoDate.safeParse(param(sp.date));
  const date = requested.success && requested.data <= today ? requested.data : today;
  const existing = await getAudit(session, school.id, date);

  return (
    <PhoneShell title="Log daily audit" subtitle={`${school.name} · ${fmtDate(date)}`} back="/" tab="log">
      <LogForm
        key={`${school.id}-${date}`}
        d={{
          schoolId: school.id,
          schoolName: school.name,
          auditDate: date,
          today,
          enrolment: school.enrolment,
          portions: school.avgDailyPortions,
          pathway: school.recoverySetup === "bsfl" ? "bsfl" : school.recoverySetup === "none" ? "landfill" : "aerobic_compost",
          existing: existing && {
            version: auditVersion(existing),
            preKg: kg(existing.preG),
            postKg: kg(existing.postG),
            stapleKg: kg(existing.postStapleG),
            vegKg: kg(existing.postVegG),
            proteinKg: kg(existing.postProteinG),
            otherKg: kg(existing.postOtherG),
            tubsKg: kg(existing.avoidableG === null ? null : existing.preG + existing.postG - existing.avoidableG),
            inputKg: kg(existing.inputG),
            pathway: existing.pathway,
            enrolment: existing.enrolmentSnapshot,
            portions: existing.portionsSnapshot,
            notes: existing.notes ?? "",
          },
        }}
      />
    </PhoneShell>
  );
}
