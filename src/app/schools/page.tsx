import Link from "next/link";
import { DesktopShell } from "@/components/shells";
import { fmtInt } from "@/domain/format";
import { listVisibleSchools } from "@/server/access";
import { requireSession } from "@/server/auth";

export const metadata = { title: "Schools" };

export default async function SchoolsPage() {
  const session = await requireSession();
  const schools = await listVisibleSchools(session);
  return (
    <DesktopShell active="schools" isLead={session.role === "lead"}>
      <h1 className="font-display text-3xl font-semibold">Schools</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {schools.map((s) => (
          <li key={s.id}>
            <Link href={`/schools/${s.id}`} className="card block text-ink no-underline hover:border-brand">
              <div className="font-semibold">{s.name}</div>
              <div className="mt-1 text-sm text-muted-2">
                {s.level === "primary" ? "Primary" : "Secondary"} · {s.district}, {s.state} · {fmtInt(s.enrolment)} pupils
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {schools.length === 0 && <p className="hint mt-6">No schools are assigned to you yet.</p>}
    </DesktopShell>
  );
}
