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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold">Schools</h1>
        {session.role === "lead" && (
          <Link href="/schools/new" className="btn-sm">
            Add school
          </Link>
        )}
      </div>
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
      {schools.length === 0 && (
        <p className="hint mt-6">
          {session.role === "lead"
            ? "No schools yet. Add the pilot schools, then invite each school's coordinator and canteen operator from Users."
            : "No schools are assigned to you yet."}
        </p>
      )}
    </DesktopShell>
  );
}
