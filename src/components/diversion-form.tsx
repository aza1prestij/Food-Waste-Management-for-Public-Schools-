"use client";
// Compost & diversion period (mockup 06): live yield, sales and net margin.
import { useActionState, useState } from "react";
import { DEFAULT_CONSTANTS } from "@/domain/constants";
import { breakEvenKg, compostYield, netMarginSen, salesSen } from "@/domain/economics";
import { fmtNumber, fmtPct, fmtRm } from "@/domain/format";
import { methaneAvoidedM3 } from "@/domain/methane";
import { saveDiversion } from "@/server/actions";
import type { ActionResult } from "@/server/errors";

export interface DiversionDefaults {
  schoolId: string;
  from: string;
  to: string;
  divertedKgFromAudits: number;
  method: "aerobic_compost" | "bsfl" | "other";
  defaultCostRm: string;
}

const n = (s: string) => (Number.isFinite(Number(s)) && s.trim() !== "" ? Number(s) : 0);

function Money({ id, label, value, onChange, suffix, error }: { id: string; label: string; value: string; onChange: (v: string) => void; suffix?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className={`flex h-[52px] items-center gap-2 rounded-xl border-[1.5px] bg-white px-4 focus-within:border-brand ${error ? "border-bad" : "border-field"}`}>
        <span className="font-semibold text-muted-2">RM</span>
        <input id={id} name={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 bg-transparent font-display text-xl font-semibold outline-none" />
        {suffix && <span className="font-semibold text-muted-2">{suffix}</span>}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function Kg({ id, label, value, onChange, hint, error }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className={`flex h-[52px] items-center rounded-xl border-[1.5px] bg-white px-4 focus-within:border-brand ${error ? "border-bad" : "border-field"}`}>
        <input id={id} name={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 bg-transparent font-display text-xl font-semibold outline-none" />
        <span className="font-semibold text-muted-2">kg</span>
      </div>
      {hint && !error && <p className="hint">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export function DiversionForm({ d }: { d: DiversionDefaults }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(saveDiversion, null);
  const c = DEFAULT_CONSTANTS;
  const [from, setFrom] = useState(d.from);
  const [to, setTo] = useState(d.to);
  const [method, setMethod] = useState(d.method);
  const [diverted, setDiverted] = useState(d.divertedKgFromAudits ? String(d.divertedKgFromAudits) : "");
  const [output, setOutput] = useState("");
  const [sold, setSold] = useState("");
  const [price, setPrice] = useState(String(c.compostPriceSenPerKg / 100));
  const [cost, setCost] = useState(d.defaultCostRm);
  const fe = state && !state.ok ? state.fieldErrors : undefined;

  const g = (kg: string) => Math.round(n(kg) * 1000);
  const priceSen = Math.round(n(price) * 100);
  const costSen = Math.round(n(cost) * 100);
  const net = netMarginSen(g(sold), priceSen, costSen);
  const be = breakEvenKg(costSen, priceSen);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="schoolId" value={d.schoolId} />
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
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="periodStart" className="label">
            From
          </label>
          <input id="periodStart" name="periodStart" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input mt-1.5" />
        </div>
        <div>
          <label htmlFor="periodEnd" className="label">
            To
          </label>
          <input id="periodEnd" name="periodEnd" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input mt-1.5" />
          {fe?.periodEnd && <p className="field-error">{fe.periodEnd}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="method" className="label">
          Method
        </label>
        <select id="method" name="method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="input mt-1.5">
          <option value="aerobic_compost">Aerobic compost</option>
          <option value="bsfl">BSFL (black soldier fly larvae)</option>
          <option value="other">Other</option>
        </select>
      </div>
      <Kg
        id="divertedKg"
        label="Food waste put in"
        value={diverted}
        onChange={setDiverted}
        error={fe?.divertedKg}
        hint={`Pre-filled from audits logged as compost or BSFL: ${fmtNumber(d.divertedKgFromAudits)} kg`}
      />
      <Kg id="outputKg" label="Bio-fertiliser made" value={output} onChange={setOutput} error={fe?.outputKg} />
      <div className="grid grid-cols-2 gap-3">
        <Kg id="soldKg" label="Sold" value={sold} onChange={setSold} error={fe?.soldKg} />
        <Money id="priceRm" label="Price" value={price} onChange={setPrice} suffix="/kg" error={fe?.priceRm} />
      </div>
      <Money id="operatingCostRm" label="Lease + running cost" value={cost} onChange={setCost} error={fe?.operatingCostRm} />

      <div className="grid grid-cols-2 gap-3">
        <div className="tile">
          <div className="text-[13px] text-muted-2">Compost yield</div>
          <div className="mt-1 font-semibold">{fmtPct(compostYield(g(output), g(diverted)))}</div>
          <div className="text-xs text-muted">Bangi ref 38.7%</div>
        </div>
        <div className="tile">
          <div className="text-[13px] text-muted-2">Sales</div>
          <div className="mt-1 font-semibold">{fmtRm(salesSen(g(sold), priceSen))}</div>
          <div className="text-xs text-muted">
            {fmtNumber(n(sold))} kg × {fmtRm(priceSen)}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="text-[13px] text-muted-2">Net this period</div>
        <div className={`num mt-1 text-2xl ${net < 0 ? "text-bad" : "text-brand"}`}>
          {net < 0 ? "− " : ""}
          {fmtRm(Math.abs(net))}
        </div>
        {be !== null && costSen > 0 && (
          <div className="mt-1 text-[13px] text-muted-2">
            Break-even needs about {fmtNumber(be, 0)} kg sold at {fmtRm(priceSen)}/kg.
          </div>
        )}
      </div>
      <p className="text-xs text-model">
        Modelled: {fmtNumber(methaneAvoidedM3(g(diverted)), 2)} m³ methane potential avoided (theoretical).
      </p>
      <button className="btn" disabled={pending}>
        {pending ? "Saving…" : "Save period"}
      </button>
    </form>
  );
}
