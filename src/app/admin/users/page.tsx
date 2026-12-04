import { notFound } from "next/navigation";
import { InviteForm } from "@/components/forms";
import { DesktopShell } from "@/components/shells";
import { listVisibleSchools } from "@/server/access";
import { changeMemberStatus } from "@/server/actions";
import { requireSession } from "@/server/auth";
import { listMembers } from "@/server/services/other";

export const metadata = { title: "Users" };

const ROLE = { field: "Field officer", coordinator: "Coordinator", lead: "Programme lead" };
const STATUS = { invited: "Invited", active: "Active", disabled: "Removed" };

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error.slice(0, 200) : null;
  const session = await requireSession();
  if (session.role !== "lead") notFound();
  const [members, schools] = await Promise.all([listMembers(session), listVisibleSchools(session)]);

  return (
    <DesktopShell active="users" isLead>
      <h1 className="font-display text-3xl font-semibold">Users</h1>
      <p className="mt-1 text-sm text-muted-2">
        Invite-only. Each person sees only the schools you assign. We store staff emails only.
      </p>

      {error && (
        <div className="alert-bad mt-4" role="alert">
          {error}
        </div>
      )}
      <div className="mt-6">
        <InviteForm schools={schools.map((s) => ({ id: s.id, name: s.name }))} />
      </div>

      <ul className="mt-4 grid gap-2 text-sm text-muted-2 sm:grid-cols-3">
        <li>
          <strong className="text-ink">Field officer</strong> logs audits and compost for assigned schools.
        </li>
        <li>
          <strong className="text-ink">Coordinator</strong> also edits the school profile and exports own school.
        </li>
        <li>
          <strong className="text-ink">Programme lead</strong> reads and exports the whole cohort, invites users.
        </li>
      </ul>

      <section className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">Email</th>
              <th className="font-medium">Role</th>
              <th className="font-medium">School</th>
              <th className="font-medium">Status</th>
              <th className="font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="py-2.5">{m.email}</td>
                <td>{ROLE[m.role]}</td>
                <td>{m.role === "lead" ? `All ${schools.length}` : (m.schoolName ?? "—")}</td>
                <td>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.status === "active" ? "bg-brand-soft text-brand" : m.status === "invited" ? "bg-warn-soft text-warn-ink" : "bg-canvas text-muted"}`}
                  >
                    {STATUS[m.status]}
                  </span>
                </td>
                <td>
                  {m.email !== session.email && (
                    <form action={changeMemberStatus}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value={m.status === "disabled" ? "active" : "disabled"} />
                      <button className="text-xs font-semibold text-brand">
                        {m.status === "disabled" ? "Restore access" : "Remove access"}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </DesktopShell>
  );
}
