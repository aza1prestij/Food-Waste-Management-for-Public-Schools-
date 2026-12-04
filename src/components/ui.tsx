import { DECAY_K_PER_YEAR, DEFAULT_CONSTANTS } from "@/domain/constants";

export function Progress({ value, label, right }: { value: number; label: string; right?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      <div className="flex justify-between text-xs text-muted-2">
        <span>{label}</span>
        <span>{right ?? `${pct}%`}</span>
      </div>
      <div
        className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  note,
  tone,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: React.ReactNode;
  tone?: "model";
}) {
  return (
    <div className={tone === "model" ? "rounded-[14px] border border-model/30 bg-model-soft p-3.5" : "tile"}>
      <div className="text-[13px] text-muted-2">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="num text-2xl">{value}</span>
        {unit && <span className="text-sm text-muted-2">{unit}</span>}
      </div>
      {note && <div className="mt-0.5 text-xs text-muted">{note}</div>}
    </div>
  );
}

/** The label every modelled methane figure carries (ARCHITECTURE.md §9.2). */
export function ModelledNote() {
  const c = DEFAULT_CONSTANTS;
  return (
    <p className="text-xs leading-snug text-model">
      Theoretical ultimate potential using L₀ = {c.l0M3PerMg} m³/Mg and GWP {c.gwpCh4}. Not measured emissions:
      real release from landfill is slow (k = {DECAY_K_PER_YEAR}/yr).
    </p>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <h2 className="text-[15px] font-semibold">{children}</h2>
      {right && <span className="text-xs text-muted">{right}</span>}
    </div>
  );
}

export function PeriodPicker({ current, base }: { current: string; base: string }) {
  const opts = [
    ["term", "This term"],
    ["4w", "Last 4 weeks"],
    ["all", "All time"],
  ] as const;
  const sep = base.includes("?") ? "&" : "?";
  return (
    <div className="flex gap-1.5 text-xs" role="group" aria-label="Period">
      {opts.map(([k, label]) => (
        <a
          key={k}
          href={`${base}${sep}period=${k}`}
          aria-current={k === current ? "true" : undefined}
          className={`rounded-full border px-3 py-1.5 font-semibold no-underline ${k === current ? "border-brand bg-brand text-white hover:text-white" : "border-line bg-white text-muted-2"}`}
        >
          {label}
        </a>
      ))}
    </div>
  );
}
