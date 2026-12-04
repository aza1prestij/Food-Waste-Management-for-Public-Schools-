import "server-only";
import { notFound } from "next/navigation";
import { listVisibleSchools, schoolPermissions, type School } from "./access";
import { currentSchoolId, requireSession, type Session } from "./auth";

export interface PhoneContext {
  session: Session;
  schools: School[];
  school: School;
  perms: ReturnType<typeof schoolPermissions>;
}

/** Session + the school a phone page works on. A `school` query param wins if the user may see it. */
export async function phoneContext(schoolParam?: string | string[]): Promise<PhoneContext | { session: Session; schools: School[]; school: null }> {
  const session = await requireSession();
  const schools = await listVisibleSchools(session);
  const ids = schools.map((s) => s.id);
  const wanted = typeof schoolParam === "string" ? schoolParam : undefined;
  const id = wanted && ids.includes(wanted) ? wanted : await currentSchoolId(session, ids);
  if (wanted && !ids.includes(wanted)) notFound();
  const school = schools.find((s) => s.id === id) ?? null;
  if (!school) return { session, schools, school: null };
  return { session, schools, school, perms: schoolPermissions(session, school.id) };
}

export const param = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
