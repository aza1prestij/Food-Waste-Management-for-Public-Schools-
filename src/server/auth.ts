import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db/client";
import { authConfigured, neonAuth } from "./neon-auth";

export type Role = "field" | "coordinator" | "lead";

export interface Session {
  email: string;
  authUserId: string | null;
  /** Highest role the user holds. */
  role: Role;
  cohortId: string;
  /** Role per assigned school. Leads have no entries; they read the whole cohort. */
  schoolRoles: Map<string, Exclude<Role, "lead">>;
  schoolIds: string[];
}

const RANK: Record<Role, number> = { field: 1, coordinator: 2, lead: 3 };

/**
 * Local development only: act as this email without a magic link, so `npm run dev`
 * works before Neon Auth is set up. Ignored on Vercel and in production builds.
 */
function devBypassEmail(): string | null {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL) return null;
  return process.env.DEV_AUTH_EMAIL?.trim().toLowerCase() || null;
}

async function signedInIdentity(): Promise<{ email: string; authUserId: string | null } | null> {
  const bypass = devBypassEmail();
  if (bypass) return { email: bypass, authUserId: null };
  if (!authConfigured()) return null;
  const { data } = await neonAuth().getSession();
  const user = data?.user;
  // Only verified emails count: access is granted by email, so it must be proven (magic link verifies it).
  if (!user?.email || !user.emailVerified) return null;
  return { email: user.email.toLowerCase(), authUserId: user.id ?? null };
}

/** The current user and their assignments, or null. Cached per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  // Every page that reads the session is private and must render per request, never at build time.
  await connection();
  const identity = await signedInIdentity();
  if (!identity) return null;

  const allRows = await db
    .select()
    .from(schema.memberships)
    .where(and(eq(schema.memberships.email, identity.email), ne(schema.memberships.status, "disabled")));
  if (!allRows.length) return null;
  // A person belongs to one cohort at a time: use the cohort of their highest role.
  const top = allRows.reduce((best, r) => (RANK[r.role] > RANK[best.role] ? r : best));
  const rows = allRows.filter((r) => r.cohortId === top.cohortId);

  // First real sign-in turns invitations into active rows. Disabled rows are never touched,
  // and the local dev bypass (no auth user id) never writes.
  if (identity.authUserId && rows.some((r) => r.status === "invited" || r.authUserId !== identity.authUserId)) {
    await db
      .update(schema.memberships)
      .set({ status: "active", authUserId: identity.authUserId, lastSignInAt: new Date(), updatedAt: new Date() })
      .where(and(eq(schema.memberships.email, identity.email), ne(schema.memberships.status, "disabled")));
  }

  const role = rows.reduce<Role>((best, r) => (RANK[r.role] > RANK[best] ? r.role : best), "field");
  const schoolRoles = new Map<string, Exclude<Role, "lead">>();
  for (const r of rows) {
    if (r.schoolId && r.role !== "lead") {
      const prev = schoolRoles.get(r.schoolId);
      if (!prev || RANK[r.role] > RANK[prev]) schoolRoles.set(r.schoolId, r.role);
    }
  }
  const cohortId = top.cohortId;
  return { email: identity.email, authUserId: identity.authUserId, role, cohortId, schoolRoles, schoolIds: [...schoolRoles.keys()] };
});

/** Redirects to sign-in when there is no session (401 equivalent for pages). */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (session) return session;
  const identity = await signedInIdentity();
  redirect(identity ? "/sign-in?error=no-access" : "/sign-in");
}

export const SCHOOL_COOKIE = "sk_school";

/** The school a phone user is working on: their choice if allowed, else their first school. */
export async function currentSchoolId(session: Session, allSchoolIdsInCohort: string[]): Promise<string | null> {
  const allowed = session.role === "lead" ? allSchoolIdsInCohort : session.schoolIds;
  const chosen = (await cookies()).get(SCHOOL_COOKIE)?.value;
  if (chosen && allowed.includes(chosen)) return chosen;
  return allowed[0] ?? null;
}
