import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/forms";
import { DesktopShell } from "@/components/shells";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { requireSession } from "@/server/auth";
import { getCohort } from "@/server/services/dashboard";

export const metadata = { title: "Add school" };

export default async function NewSchoolPage() {
  const session = await requireSession();
  if (session.role !== "lead") notFound();
  const cohort = await getCohort(session);
  return (
    <DesktopShell active="schools" isLead crumbs={[{ label: "Schools", href: "/schools" }, { label: "Add school" }]}>
      <h1 className="font-display text-3xl font-semibold">Add school</h1>
      <p className="mt-1 mb-6 max-w-2xl text-sm text-muted-2">
        Adds a school to {cohort.name}. Enrolment and portions pre-fill the daily log and can be changed later.
      </p>
      <div className="max-w-3xl">
        <ProfileForm
          d={{
            act672: false,
            schoolId: "",
            name: "",
            state: "Selangor",
            district: cohort.district,
            level: "primary",
            enrolment: 0,
            avgDailyPortions: 0,
            recoverySetup: "none",
            baselineStart: "",
            baselineEnd: "",
            cohortName: cohort.name,
            baselineDays: 0,
            minDays: DEFAULT_CONSTANTS.ownBaselineMinDays,
          }}
        />
      </div>
    </DesktopShell>
  );
}
