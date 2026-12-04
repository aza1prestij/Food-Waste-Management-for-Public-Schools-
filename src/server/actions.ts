"use server";
// Server actions. Each follows ARCHITECTURE.md §8.2: session → Zod parse → access check → service.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuditInput } from "@/schemas/audit";
import { DiversionInput, InviteInput, SchoolInput, SignInInput } from "@/schemas/other";
import { uuid } from "@/schemas/common";
import { assertCanReadSchool } from "./access";
import { requireSession, SCHOOL_COOKIE } from "./auth";
import { failure, invalid, log, type ActionResult } from "./errors";
import { authConfigured, neonAuth } from "./neon-auth";
import { logAudit, type AuditRow } from "./services/audits";
import { inviteMember, isInvited, logDiversion, setMemberStatus, updateSchool } from "./services/other";

const form = (fd: FormData) => Object.fromEntries(fd.entries());

async function appOrigin(): Promise<string> {
  if (process.env.APP_BASE_URL) return process.env.APP_BASE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

// ---------- Sign in / out ----------

export async function sendSignInLink(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = SignInInput.safeParse(form(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { email } = parsed.data;
  const sent: ActionResult = { ok: true, data: undefined };
  try {
    // Same answer whether or not the email is invited, so addresses can't be probed.
    if (!(await isInvited(email))) {
      log("sign_in_not_invited", { emailDomain: email.split("@")[1] });
      return sent;
    }
    if (!authConfigured()) return { ok: false, message: "Sign-in isn't set up on this server yet." };
    const { error } = await neonAuth().signIn.magicLink({ email, callbackURL: `${await appOrigin()}/` });
    if (error) throw new Error(error.message ?? "magic link failed");
    return sent;
  } catch (err) {
    console.error(JSON.stringify({ level: "error", where: "sendSignInLink", error: String(err) }));
    return { ok: false, message: "We couldn't send the link. Try again in a moment." };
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
    await assertCanReadSchool(session, schoolId.data);
    (await cookies()).set(SCHOOL_COOKIE, schoolId.data, { httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  }
  const next = String(fd.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

// ---------- Daily audit ----------

export type SaveAuditResult = ActionResult<undefined> | { ok: false; message: string; conflict: AuditRow };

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
    return { ok: false, message: "This day is already logged.", conflict: outcome.existing };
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
  // The first sign-in link doubles as the invitation email.
  let emailed = false;
  if (authConfigured()) {
    try {
      const { error } = await neonAuth().signIn.magicLink({ email: parsed.data.email, callbackURL: `${await appOrigin()}/` });
      emailed = !error;
    } catch (err) {
      console.error(JSON.stringify({ level: "error", where: "invite.magicLink", error: String(err) }));
    }
  }
  revalidatePath("/admin/users");
  return {
    ok: true,
    data: emailed
      ? `Invited ${parsed.data.email}. They've been emailed a sign-in link.`
      : `Invited ${parsed.data.email}. Ask them to sign in with that email.`,
  };
}

export async function changeMemberStatus(fd: FormData) {
  const session = await requireSession();
  const id = uuid.safeParse(fd.get("id"));
  const status = fd.get("status") === "disabled" ? "disabled" : "active";
  if (id.success) {
    try {
      await setMemberStatus(session, id.data, status);
    } catch (err) {
      failure("changeMemberStatus", err);
    }
  }
  revalidatePath("/admin/users");
}
