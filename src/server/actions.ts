"use server";
// Server actions. Each follows ARCHITECTURE.md §8.2: session → Zod parse → access check → service.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuditInput } from "@/schemas/audit";
import { DiversionInput, InviteInput, NewSchoolInput, SchoolInput, SignInInput } from "@/schemas/other";
import { uuid } from "@/schemas/common";
import { assertCanReadSchool } from "./access";
import { requireSession, SCHOOL_COOKIE } from "./auth";
import { failure, invalid, log, type ActionResult } from "./errors";
import { authConfigured, neonAuth } from "./neon-auth";
import { auditVersion, logAudit, type AuditRow } from "./services/audits";
import { createSchool, inviteMember, isInvited, logDiversion, setMemberStatus, updateSchool } from "./services/other";

const form = (fd: FormData) => Object.fromEntries(fd.entries());

/** Internal paths only: no scheme, no "//", no backslashes. */
function safeNext(v: FormDataEntryValue | null): string {
  const next = typeof v === "string" ? v : "/";
  return /^\/(?!\/)[A-Za-z0-9/_\-?=&.%]*$/.test(next) ? next : "/";
}

// ---------- Sign in / out ----------

/**
 * Step 1 of sign-in: is this email invited? The browser then asks Neon Auth for the magic link
 * (step 2, components/forms.tsx). Access is decided by memberships, not by having an auth account.
 */
export async function checkInvited(_prev: ActionResult<string> | null, fd: FormData): Promise<ActionResult<string>> {
  const parsed = SignInInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  try {
    if (!(await isInvited(parsed.data.email))) {
      return { ok: false, message: "That email isn't invited to the pilot yet. Ask your PPD programme lead to add you." };
    }
    if (!authConfigured()) return { ok: false, message: "Sign-in isn't set up on this server yet." };
    return { ok: true, data: parsed.data.email };
  } catch (err) {
    console.error(JSON.stringify({ level: "error", where: "checkInvited", error: String(err) }));
    return { ok: false, message: "We couldn't check that email. Try again in a moment." };
  }
}

export async function signOut() {
  if (authConfigured()) {
    try {
      await neonAuth().signOut();
    } catch (err) {
      console.error(JSON.stringify({ level: "error", where: "signOut", error: String(err) }));
    }
  }
  (await cookies()).delete(SCHOOL_COOKIE);
  redirect("/sign-in");
}

// ---------- School picker ----------

export async function chooseSchool(fd: FormData) {
  const session = await requireSession();
  const schoolId = uuid.safeParse(fd.get("schoolId"));
  if (schoolId.success) {
    try {
      await assertCanReadSchool(session, schoolId.data);
      (await cookies()).set(SCHOOL_COOKIE, schoolId.data, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
    } catch (err) {
      failure("chooseSchool", err);
    }
  }
  redirect(safeNext(fd.get("next")));
}

// ---------- Daily audit ----------

export type SaveAuditResult =
  | ActionResult<undefined>
  | { ok: false; message: string; conflict: AuditRow; conflictVersion: string };

export async function saveAudit(_prev: SaveAuditResult | null, fd: FormData): Promise<SaveAuditResult> {
  const session = await requireSession();
  const parsed = AuditInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  let outcome;
  try {
    outcome = await logAudit(session, parsed.data);
  } catch (err) {
    return failure("saveAudit", err);
  }
  if (outcome.status === "exists") {
    return {
      ok: false,
      message: "This day is already logged.",
      conflict: outcome.existing,
      conflictVersion: auditVersion(outcome.existing),
    };
  }
  log("audit_saved", { schoolId: parsed.data.schoolId, date: outcome.auditDate, overwrite: parsed.data.overwrite });
  revalidatePath("/", "layout");
  redirect(`/log/result?school=${parsed.data.schoolId}&date=${outcome.auditDate}`);
}

// ---------- Diversion ----------

export async function saveDiversion(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = DiversionInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await logDiversion(session, parsed.data);
  } catch (err) {
    return failure("saveDiversion", err);
  }
  revalidatePath("/diversion");
  redirect("/diversion?saved=1");
}

// ---------- School profile ----------

export async function saveSchool(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = SchoolInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await updateSchool(session, parsed.data);
  } catch (err) {
    return failure("saveSchool", err);
  }
  revalidatePath("/", "layout");
  redirect(`/schools/${parsed.data.schoolId}?saved=1`);
}

export async function addSchool(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = NewSchoolInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  let id: string;
  try {
    id = await createSchool(session, parsed.data);
  } catch (err) {
    return failure("addSchool", err);
  }
  log("school_added", { schoolId: id });
  revalidatePath("/", "layout");
  redirect(`/schools/${id}?saved=1`);
}

// ---------- Users ----------

export async function invite(_prev: ActionResult<string> | null, fd: FormData): Promise<ActionResult<string>> {
  const session = await requireSession();
  const parsed = InviteInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await inviteMember(session, parsed.data);
  } catch (err) {
    return failure("invite", err);
  }
  revalidatePath("/admin/users");
  return {
    ok: true,
    data: `Invited ${parsed.data.email}. Tell them to sign in at this site with that email; they'll get a link.`,
  };
}

export async function changeMemberStatus(fd: FormData) {
  const session = await requireSession();
  const id = uuid.safeParse(fd.get("id"));
  const status = fd.get("status") === "disabled" ? "disabled" : "active";
  let error: string | null = null;
  if (id.success) {
    try {
      await setMemberStatus(session, id.data, status);
    } catch (err) {
      const res = failure("changeMemberStatus", err);
      error = res.ok ? null : res.message;
    }
  }
  revalidatePath("/admin/users");
  redirect(error ? `/admin/users?error=${encodeURIComponent(error)}` : "/admin/users");
}
