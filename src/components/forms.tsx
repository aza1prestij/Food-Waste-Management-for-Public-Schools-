"use client";
// Smaller client forms: sign-in, school profile, invite.
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { isAct672State, MALAYSIAN_STATES } from "@/domain/act672";
import { authClient } from "@/lib/auth-client";
import { addSchool, checkInvited, invite, saveSchool } from "@/server/actions";
import type { ActionResult } from "@/server/errors";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

/**
 * React resets a <form action={...}> after every submit, which would clear what someone typed when the
 * server rejects it. Submitting through a transition keeps the fields as they are.
 */
const keepValues = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};

// ---------- Sign in (mockup 01) ----------

export function SignInForm({ initialError }: { initialError?: string }) {
  const [sent, setSent] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [state, action, pending] = useActionState<ActionResult<string> | null, FormData>(async (prev, fd) => {
    setLinkError(null);
    const res = await checkInvited(prev, fd);
    if (res.ok) {
      try {
        const out = await authClient.signIn.magicLink({ email: res.data, callbackURL: "/auth/callback" });
        if (out && typeof out === "object" && "error" in out && out.error) throw out.error;
        setSent(true);
      } catch (err) {
        console.error(err);
        setLinkError("We couldn't send the link. Try again in a moment.");
      }
    }
    return res;
  }, null);
  if (sent) {
    return (
      <div className="alert-ok" role="status">
        <strong>Link sent.</strong> Open it on this phone. It expires in 15 minutes.
      </div>
    );
  }
  const err = linkError ?? (state && !state.ok ? (state.fieldErrors?.email ?? state.message) : initialError);
  return (
    <form action={action} className="flex flex-col gap-2.5" noValidate>
      <label htmlFor="email" className="label">
        Work email
      </label>
      <input id="email" name="email" type="email" autoComplete="email" inputMode="email" required className="input" />
      {err && <p className="field-error">{err}</p>}
      <button className="btn mt-2" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}

// ---------- School profile (mockup 08) ----------

export interface ProfileDefaults {
  act672: boolean;
  /** Empty for a new school. */
  schoolId: string;
  name: string;
  state: string;
  district: string;
  level: "primary" | "secondary";
  enrolment: number;
  avgDailyPortions: number;
  recoverySetup: "none" | "leased_composter" | "drum" | "bsfl";
  baselineStart: string;
  baselineEnd: string;
  cohortName: string;
  baselineDays: number;
  minDays: number;
}

export function ProfileForm({ d }: { d: ProfileDefaults }) {
  const isNew = !d.schoolId;
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(isNew ? addSchool : saveSchool, null);
  const [st, setSt] = useState(d.state);
  const [act, setAct] = useState<"mandatory" | "voluntary">(d.act672 ? "mandatory" : "voluntary");
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form onSubmit={keepValues(action)} className="flex flex-col gap-6" noValidate>
      {!isNew && <input type="hidden" name="schoolId" value={d.schoolId} />}
      {state && !state.ok && (
        <div className="alert-bad" role="alert">
          {state.message}
          {fe && (
            <ul className="mt-1 list-disc pl-5">
              {Object.values(fe).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-[15px] font-semibold sm:col-span-2">Identity</h2>
        <Field id="name" label="School name" error={fe?.name}>
          <input id="name" name="name" defaultValue={d.name} className="input" />
        </Field>
        <Field id="state" label="State" error={fe?.state}>
          <select
            id="state"
            name="state"
            value={st}
            onChange={(e) => {
              setSt(e.target.value);
              setAct(isAct672State(e.target.value) ? "mandatory" : "voluntary");
            }}
            className="input"
          >
            {MALAYSIAN_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field id="district" label="District" error={fe?.district}>
          <input id="district" name="district" defaultValue={d.district} className="input" />
        </Field>
        <Field id="act672" label="Act 672 source separation">
          <select
            id="act672"
            name="act672"
            value={act}
            onChange={(e) => setAct(e.target.value as "mandatory" | "voluntary")}
            className="input"
          >
            <option value="mandatory">Mandatory (the local council has adopted Act 672)</option>
            <option value="voluntary">Voluntary</option>
          </select>
          <span className="hint">
            Defaults from the state. Selangor is adopting the Act council by council, so check with your PBT.
          </span>
        </Field>
        <Field id="level" label="Level">
          <select id="level" name="level" defaultValue={d.level} className="input">
            <option value="primary">Primary</option>
            <option value="secondary">Secondary</option>
          </select>
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="label">Cohort</span>
          <div className="flex h-[52px] items-center rounded-xl bg-canvas px-4 text-sm">{d.cohortName}</div>
        </div>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <h2 className="text-[15px] font-semibold sm:col-span-2">Daily defaults</h2>
        <Field id="enrolment" label="Enrolment (pupils)" error={fe?.enrolment}>
          <input id="enrolment" name="enrolment" inputMode="numeric" defaultValue={d.enrolment || ""} className="input" />
        </Field>
        <Field id="avgDailyPortions" label="Average meal portions / day" error={fe?.avgDailyPortions}>
          <input id="avgDailyPortions" name="avgDailyPortions" inputMode="numeric" defaultValue={d.avgDailyPortions || ""} className="input" />
        </Field>
        <Field id="recoverySetup" label="Food waste recovery">
          <select id="recoverySetup" name="recoverySetup" defaultValue={d.recoverySetup} className="input">
            <option value="leased_composter">Leased aerobic composter</option>
            <option value="drum">Garden drum</option>
            <option value="bsfl">BSFL</option>
            <option value="none">None</option>
          </select>
        </Field>
      </section>

      <section className="card grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-[15px] font-semibold">Baseline period</h2>
          <p className="hint mt-1">
            Your own baseline replaces the 12.2 g reference once it has at least {d.minDays} audit days.
          </p>
        </div>
        <Field id="baselineStart" label="Start">
          <input id="baselineStart" name="baselineStart" type="date" defaultValue={d.baselineStart} className="input" />
        </Field>
        <Field id="baselineEnd" label="End" error={fe?.baselineEnd}>
          <input id="baselineEnd" name="baselineEnd" type="date" defaultValue={d.baselineEnd} className="input" />
        </Field>
        {!isNew && (
          <p className="text-sm text-muted-2 sm:col-span-2">
            {d.baselineDays} of {d.minDays} days logged in this period
          </p>
        )}
      </section>

      <div className="flex justify-end gap-2">
        <Link href={isNew ? "/schools" : `/schools/${d.schoolId}`} className="btn-secondary">
          Cancel
        </Link>
        <button className="btn" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Add school" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

// ---------- Invite (mockup 12) ----------

export function InviteForm({ schools }: { schools: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<ActionResult<string> | null, FormData>(invite, null);
  const [role, setRole] = useState("field");
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form onSubmit={keepValues(action)} className="card grid gap-4 sm:grid-cols-[2fr_1.4fr_1.6fr_auto] sm:items-end" noValidate>
      <h2 className="text-[15px] font-semibold sm:col-span-4">Invite someone</h2>
      <Field id="email" label="Email" error={fe?.email}>
        <input id="email" name="email" type="email" className="input" />
      </Field>
      <Field id="role" label="Role">
        <select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value)} className="input">
          <option value="field">Field officer / canteen operator</option>
          <option value="coordinator">School coordinator</option>
          <option value="lead">Programme lead</option>
        </select>
      </Field>
      <Field id="schoolId" label="School" error={fe?.schoolId}>
        <select id="schoolId" name="schoolId" className="input" disabled={role === "lead"} defaultValue="">
          <option value="">{role === "lead" ? "Whole cohort" : "Choose a school"}</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <button className="btn" disabled={pending}>
        {pending ? "Sending…" : "Send invite"}
      </button>
      {state && (
        <p className={`sm:col-span-4 ${state.ok ? "text-sm text-brand" : "field-error"}`} role="status">
          {state.ok ? state.data : state.message}
        </p>
      )}
    </form>
  );
}
