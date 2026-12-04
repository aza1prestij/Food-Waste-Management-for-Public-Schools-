import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/forms";
import { DesktopShell } from "@/components/shells";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { uuid } from "@/schemas/common";
import { assertCanEditSchool } from "@/server/access";
import { requireSession } from "@/server/auth";
import { AppError } from "@/server/errors";
import { getCohort, resolvePeriod, schoolDashboard } from "@/server/services/dashboard";

export const metadata = { title: "School profile" };

export default async function ProfilePage({ params }: PageProps<"/schools/[id]/profile">) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const session = await requireSession();
  let school;
  try {
    school = await assertCanEditSchool(session, id);
  } catch (err) {
    if (err instanceof AppError) notFound();
    throw err;
  }
  const [cohort, period] = await Promise.all([getCohort(session), resolvePeriod(session, "all")]);
  const { stats } = await schoolDashboard(session, id, period);

  return (
    <DesktopShell
      active="schools"
      isLead={session.role === "lead"}
      crumbs={[{ label: school.name, href: `/schools/${id}` }, { label: "Profile" }]}
    >
      <h1 className="font-display text-3xl font-semibold">School profile</h1>
      <p className="mt-1 mb-6 max-w-2xl text-sm text-muted-2">
        These values pre-fill the daily log. Each audit keeps the enrolment and portions used that day, so editing here
        never changes past results.
      </p>
      <div className="max-w-3xl">
        <ProfileForm
          d={{
            act672: school.act672,
            schoolId: id,
            name: school.name,
            state: school.state,
            district: school.district,
            level: school.level,
            enrolment: school.enrolment,
            avgDailyPortions: school.avgDailyPortions,
            recoverySetup: school.recoverySetup,
            baselineStart: school.baselineStart ?? "",
            baselineEnd: school.baselineEnd ?? "",
            cohortName: cohort.name,
            baselineDays: stats.ownBaselineDays,
            minDays: DEFAULT_CONSTANTS.ownBaselineMinDays,
          }}
        />
      </div>
    </DesktopShell>
  );
}
