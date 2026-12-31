"use client";
// Daily audit form (mockups 03, S1, S2, S3). Live preview runs in the browser with the same
// domain functions the server uses; the server re-validates everything.
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { avoidableFromTubsG, logWarnings, PATHWAYS, type Pathway } from "@/domain/audit";
import { DEFAULT_CONSTANTS, SOFT_WARN_KG_PER_STREAM } from "@/domain/constants";
import { fmtDate, fmtKgFromG, fmtNumber } from "@/domain/format";
import { perCapitaG, perPortionG } from "@/domain/metrics";
import { saveAudit, type SaveAuditResult } from "@/server/actions";

const PATHWAY_LABEL: Record<Pathway, string> = {
  landfill: "Landfill bin",
  aerobic_compost: "Aerobic compost",
  bsfl: "BSFL",
  other: "Other",
};

export interface LogDefaults {
  schoolId: string;
  schoolName: string;
  auditDate: string;
  today: string;
  enrolment: number;
  portions: number;
  pathway: Pathway;
  existing: null | {
    version: string;
    preKg: string;
    postKg: string;
    stapleKg: string;
    vegKg: string;
    proteinKg: string;
    otherKg: string;
    tubsKg: string;
    inputKg: string;
    pathway: Pathway;
    enrolment: number;
    portions: number;
    notes: string;
  };
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

function KgInput({
  id,
  label,
  value,
  onChange,
  error,
  big,
  hint,
}: {
  id: string;
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  big?: boolean;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div
        className={`flex items-center rounded-xl border-[1.5px] bg-white px-4 focus-within:border-brand ${error ? "border-bad" : "border-field"} ${big ? "h-[60px]" : "h-[52px]"}`}
      >
        <input
          id={id}
          name={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(",", "."))}
          className={`w-full min-w-0 flex-1 bg-transparent font-display font-semibold outline-none ${big ? "text-[26px]" : "text-xl"}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        />
        <span className="text-lg font-semibold text-muted-2">kg</span>
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function LogForm({ d }: { d: LogDefaults }) {
  const e = d.existing;
  const [state, action, pending] = useActionState<SaveAuditResult | null, FormData>(saveAudit, null);
  const formRef = useRef<HTMLFormElement>(null);

  const [date, setDate] = useState(d.auditDate);
  const [pre, setPre] = useState(e?.preKg ?? "");
  const [post, setPost] = useState(e?.postKg ?? "");
  const [split, setSplit] = useState(!!(e && (e.stapleKg || e.vegKg || e.proteinKg || e.otherKg)));
  const [staple, setStaple] = useState(e?.stapleKg ?? "");
  const [veg, setVeg] = useState(e?.vegKg ?? "");
  const [protein, setProtein] = useState(e?.proteinKg ?? "");
  const [other, setOther] = useState(e?.otherKg ?? "");
  const [tubs, setTubs] = useState(e?.tubsKg ?? "");
  const [input, setInput] = useState(e?.inputKg ?? "");
  const [pathway, setPathway] = useState<Pathway>(e?.pathway ?? d.pathway);
  const [enrolment, setEnrolment] = useState(String(e?.enrolment ?? d.enrolment));
  const [portions, setPortions] = useState(String(e?.portions ?? d.portions));
  const [editCounts, setEditCounts] = useState(false);
  const [notes, setNotes] = useState(e?.notes ?? "");
  const [overwrite, setOverwrite] = useState(!!e);
  const [version, setVersion] = useState(e?.version ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [showWarn, setShowWarn] = useState(false);

  const preN = num(pre);
  const postN = num(post);
  const totalG = (Number.isFinite(preN) ? preN : 0) * 1000 + (Number.isFinite(postN) ? postN : 0) * 1000;
  const tubsN = num(tubs);
  const avoidableG = Number.isFinite(tubsN)
    ? avoidableFromTubsG({ preG: (preN || 0) * 1000, postG: (postN || 0) * 1000 }, tubsN * 1000)
    : null;
  // An entry saved before this weight was needed can still be corrected without inventing one.
  const tubsNotWeighed = !!e && e.tubsKg === "" && overwrite && date === d.auditDate;
  const tubsTooHeavy = avoidableG !== null && avoidableG < -0.5;
  const enrolN = Number(enrolment) || 0;
  const portN = Number(portions) || 0;
  const w = logWarnings({ preKg: preN || 0, postKg: postN || 0, enrolment: enrolN });
  const hasWarning = w.preHigh || w.postHigh || w.maybeGrams;
  const fe = state && !state.ok && "fieldErrors" in state ? state.fieldErrors : undefined;
  const conflict = state && !state.ok && "conflict" in state ? state.conflict : null;
  const conflictVersion = state && !state.ok && "conflictVersion" in state ? state.conflictVersion : "";

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    if (hasWarning && !confirmed) {
      ev.preventDefault();
      setShowWarn(true);
    }
  }

  function saveAnyway() {
    flushSync(() => {
      setConfirmed(true);
      setShowWarn(false);
    });
    formRef.current?.requestSubmit();
  }

  function replaceWithMine() {
    flushSync(() => {
      setOverwrite(true);
      setVersion(conflictVersion);
      setConfirmed(true);
    });
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="schoolId" value={d.schoolId} />
      <input type="hidden" name="overwrite" value={overwrite ? "true" : "false"} />
      <input type="hidden" name="expectedVersion" value={version} />
      <input type="hidden" name="tubsNotWeighed" value={tubsNotWeighed ? "true" : "false"} />
      <input type="hidden" name="enrolment" value={enrolment} />
      <input type="hidden" name="portions" value={portions} />

      {state && !state.ok && !conflict && (
        <div className="alert-bad" role="alert">
          <strong>{state.message}</strong>
          {!fe && (
            <span>
              {" "}
              Your numbers are still here. Move closer to Wi-Fi or try again. Still no signal? Write{" "}
              <strong>
                {pre || "—"} kg / {post || "—"} kg / {tubs || "—"} kg
              </strong>{" "}
              on the paper sheet and add it later from History.
            </span>
          )}
        </div>
      )}

      {e && !conflict && (
        <div className="alert-ok">
          This day is already logged. Saving replaces it; the old values are kept in the change log.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-2">
        <label className="sr-only" htmlFor="auditDate">
          Audit date
        </label>
        <input
          id="auditDate"
          name="auditDate"
          type="date"
          max={d.today}
          value={date}
          onChange={(ev) => {
            // A different day must never silently replace that day's entry.
            setDate(ev.target.value);
            setOverwrite(false);
            setVersion("");
          }}
          className="h-8 rounded-full border border-line bg-white px-3 text-xs"
        />
        {editCounts ? null : (
          <>
            <span className="rounded-full border border-line bg-white px-2.5 py-1.5">Enrolment {fmtNumber(enrolN, 0)}</span>
            <span className="rounded-full border border-line bg-white px-2.5 py-1.5">Portions {fmtNumber(portN, 0)}</span>
            <button type="button" onClick={() => setEditCounts(true)} className="px-1 py-1.5 font-semibold text-brand">
              Change for today
            </button>
          </>
        )}
      </div>
      {fe?.auditDate && <p className="field-error">{fe.auditDate}</p>}

      {editCounts && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="enrolmentToday" className="label">
              Pupils today
            </label>
            <input
              id="enrolmentToday"
              inputMode="numeric"
              className="input mt-1.5"
              value={enrolment}
              onChange={(ev) => setEnrolment(ev.target.value)}
            />
            {fe?.enrolment && <p className="field-error">{fe.enrolment}</p>}
          </div>
          <div>
            <label htmlFor="portionsToday" className="label">
              Portions today
            </label>
            <input
              id="portionsToday"
              inputMode="numeric"
              className="input mt-1.5"
              value={portions}
              onChange={(ev) => setPortions(ev.target.value)}
            />
            {fe?.portions && <p className="field-error">{fe.portions}</p>}
          </div>
        </div>
      )}

      <KgInput
        id="preKg"
        big
        label="Pre-consumer (kitchen) waste"
        value={pre}
        onChange={(v) => {
          setPre(v);
          setConfirmed(false);
        }}
        error={fe?.preKg}
        hint="The whole kitchen bin and its small tub: trimmings, spoiled food and food not served or sold."
      />
      <KgInput
        id="postKg"
        big
        label="Post-consumer (plate) waste"
        value={post}
        onChange={(v) => {
          setPost(v);
          setConfirmed(false);
        }}
        error={fe?.postKg}
        hint="The whole plate bin and its small tub: everything left on plates and trays."
      />

      {split ? (
        <fieldset className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-3">
          <legend className="px-1 text-[13px] font-semibold">Post-consumer (plate) waste by type (optional)</legend>
          <KgInput id="postStapleKg" label="Staple (rice)" value={staple} onChange={setStaple} error={fe?.postStapleKg} />
          <KgInput id="postVegKg" label="Vegetable" value={veg} onChange={setVeg} error={fe?.postVegKg} />
          <KgInput id="postProteinKg" label="Protein" value={protein} onChange={setProtein} error={fe?.postProteinKg} />
          <KgInput id="postOtherKg" label="Other" value={other} onChange={setOther} error={fe?.postOtherKg} />
        </fieldset>
      ) : (
        <button type="button" onClick={() => setSplit(true)} className="self-start py-1 text-[13px] font-semibold text-brand">
          + Split by staple / vegetable / protein / other (optional)
        </button>
      )}

      <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3">
        <KgInput
          id="tubsKg"
          label="Peels, bones and shells only (unavoidable)"
          value={tubs}
          onChange={setTubs}
          error={
            tubsTooHeavy
              ? "Peels, bones and shells can't be more than pre-consumer and post-consumer waste together."
              : avoidableG === null || tubsN < 0
                ? fe?.tubsKg
                : undefined
          }
          hint={
            tubsNotWeighed
              ? "This day was saved without this weight. Leave it blank if you don't have it."
              : "Weigh the two small tubs together, every day. They are already counted above. Enter 0 if there were none."
          }
        />
        {avoidableG !== null && !tubsTooHeavy && tubsN >= 0 && (
          <p className="text-sm" role="status">
            Avoidable waste, food that could have been eaten:{" "}
            <strong>
              {fmtKgFromG(totalG)} − {fmtKgFromG(tubsN * 1000)} = {fmtKgFromG(avoidableG)} kg
            </strong>
          </p>
        )}
        {/* New tab, so weights already typed here are not lost. */}
        <a href="/sop#sort" target="_blank" className="inline-flex min-h-11 items-center self-start text-[13px] font-semibold">
          How do I sort and weigh? (opens a new tab)
        </a>
      </div>

      <KgInput
        id="inputKg"
        label={
          <>
            Total food prepared <span className="font-normal text-muted">(optional)</span>
          </>
        }
        value={input}
        onChange={setInput}
        error={fe?.inputKg}
      />

      <fieldset>
        <legend className="label mb-2">Where did it go?</legend>
        <div className="grid grid-cols-2 gap-2">
          {PATHWAYS.map((p) => (
            <label
              key={p}
              className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-[1.5px] px-3 py-1.5 text-sm font-semibold ${pathway === p ? "border-brand bg-brand-soft text-brand" : "border-field bg-white"}`}
            >
              <input
                type="radio"
                name="pathway"
                value={p}
                checked={pathway === p}
                onChange={() => setPathway(p)}
                className="accent-brand"
              />
              {p === "bsfl" ? (
                <span className="leading-tight">
                  BSFL
                  <span className="block text-[11px] font-normal text-muted">Black soldier fly larvae</span>
                </span>
              ) : (
                PATHWAY_LABEL[p]
              )}
            </label>
          ))}
        </div>
        {fe?.pathway && <p className="field-error">{fe.pathway}</p>}
        <details className="mt-2 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand">Which one should I choose?</summary>
          <ul className="flex flex-col gap-1.5 text-muted-2">
            <li><strong>Landfill bin:</strong> it went out with the normal rubbish.</li>
            <li><strong>Aerobic compost:</strong> it went into a compost bin or composting machine.</li>
            <li><strong>BSFL:</strong> it was fed to black soldier fly larvae.</li>
            <li><strong>Other:</strong> anything else, or you don&apos;t know.</li>
          </ul>
          {/* New tab, so weights already typed here are not lost. */}
          <a href="/sop/recovery" target="_blank" className="mt-2 inline-flex min-h-11 items-center font-semibold">
            Where can food waste go? (opens a new tab)
          </a>
        </details>
      </fieldset>

      <div>
        <label htmlFor="notes" className="label">
          Notes <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="notes" name="notes" className="input mt-1.5" value={notes} onChange={(ev) => setNotes(ev.target.value)} maxLength={500} />
      </div>

      {w.maybeGrams && (
        <div className="alert-warn" role="status">
          <strong>Did you mean grams?</strong> {fmtNumber(w.gPerStudent)} g per student is more than{" "}
          {10}× the baseline. Check the scale shows kg.
        </div>
      )}

      {showWarn && hasWarning && (
        <div className="alert-warn flex flex-col gap-3" role="alertdialog" aria-label="Check the numbers">
          {w.preHigh && <p>{pre} kg of pre-consumer (kitchen) waste is high for one stream.</p>}
          {w.postHigh && <p>{post} kg of post-consumer (plate) waste is high for one stream.</p>}
          <p>
            Check the bin holds only this school&apos;s waste and the scale shows kg. Over {SOFT_WARN_KG_PER_STREAM} kg per stream is
            a soft warning: you can still save. Over 500 kg is blocked as a likely grams entry.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-sm-secondary" onClick={() => setShowWarn(false)}>
              Fix the number
            </button>
            <button type="button" className="btn-sm" onClick={saveAnyway}>
              It&apos;s correct, save anyway
            </button>
          </div>
        </div>
      )}

      {conflict && (
        <div className="card flex flex-col gap-3 border-warn" role="alertdialog" aria-label="Day already logged">
          <h2 className="font-semibold">{fmtDate(conflict.auditDate)} is already logged</h2>
          <p className="hint">Each school has one audit per day. Someone else saved this day first.</p>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="tile">
              <div className="text-xs text-muted">Saved</div>
              <div className="num text-lg">{fmtKgFromG(conflict.preG + conflict.postG)} kg</div>
              <div className="text-xs text-muted-2">
                {fmtKgFromG(conflict.preG)} + {fmtKgFromG(conflict.postG)} · {PATHWAY_LABEL[conflict.pathway]}
              </div>
              <div className="text-xs text-muted">by {conflict.updatedBy.replace(/@.*/, "@…")}</div>
            </div>
            <div className="tile border-brand">
              <div className="text-xs text-muted">Yours</div>
              <div className="num text-lg">{fmtKgFromG(totalG)} kg</div>
              <div className="text-xs text-muted-2">
                {pre} + {post} · {PATHWAY_LABEL[pathway]}
              </div>
              <div className="text-xs text-muted">you, now</div>
            </div>
          </div>
          <p className="hint">Replacing keeps a record of the old values in the change log.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-sm" onClick={replaceWithMine}>
              Replace with mine
            </button>
            <Link className="btn-sm-secondary" href={`/log/result?school=${d.schoolId}&date=${conflict.auditDate}`}>
              Keep the saved entry
            </Link>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 flex items-center justify-between gap-3 border-t border-line bg-white px-5 py-3">
        <div className="text-sm">
          <span className="text-muted-2">Total waste </span>
          <span className="num text-lg">{fmtKgFromG(totalG)}</span> kg
          <div className="text-xs text-muted-2">
            <span className="num">{fmtNumber(perCapitaG(totalG, enrolN))}</span> g/student ·{" "}
            <span className="num">{fmtNumber(perPortionG(totalG, portN))}</span> g/portion
          </div>
        </div>
        <button className="btn min-w-36" disabled={pending}>
          {pending ? "Saving…" : "Save audit"}
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        Reference {DEFAULT_CONSTANTS.baselineGPerStudentDay} g per student per day.
      </p>
    </form>
  );
}
