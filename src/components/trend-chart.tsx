import type { WeekPoint } from "@/domain/audit";
import { fmtNumber } from "@/domain/format";

/** Stacked weekly bars (kitchen + plate g/student/day) with a baseline line. Plain SVG, no chart library. */
export function TrendChart({ weeks, baseline }: { weeks: WeekPoint[]; baseline: number }) {
  if (!weeks.length) return <p className="hint">No audits in this period yet.</p>;
  const max = Math.max(baseline * 1.25, ...weeks.map((w) => w.gPerStudentDay ?? 0));
  const W = 640;
  const H = 220;
  const pad = { l: 8, r: 8, t: 22, b: 26 };
  const bw = (W - pad.l - pad.r) / weeks.length;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const baseY = y(baseline);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Grams per student per day, by week">
        {weeks.map((w, i) => {
          const x = pad.l + i * bw + bw * 0.18;
          const width = bw * 0.64;
          const pre = w.preGPerStudentDay ?? 0;
          const post = w.postGPerStudentDay ?? 0;
          return (
            <g key={w.weekStart}>
              <rect x={x} y={y(pre + post)} width={width} height={y(pre) - y(pre + post)} fill="#7FB89A" rx="2" />
              <rect x={x} y={y(pre)} width={width} height={H - pad.b - y(pre)} fill="#1F6F4A" />
              <text x={x + width / 2} y={y(pre + post) - 5} textAnchor="middle" fontSize="12" fill="#1B1F1D">
                {fmtNumber(w.gPerStudentDay)}
              </text>
              <text x={x + width / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#5A625E">
                W{i + 1}
              </text>
            </g>
          );
        })}
        <line x1={pad.l} x2={W - pad.r} y1={baseY} y2={baseY} stroke="#B45309" strokeDasharray="5 4" strokeWidth="1.5" />
        <text x={W - pad.r} y={baseY - 5} textAnchor="end" fontSize="12" fill="#B45309">
          Baseline {fmtNumber(baseline)}
        </text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-2">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-brand" /> Pre-consumer (kitchen)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-[#7FB89A]" /> Post-consumer (plate)
        </span>
      </figcaption>
    </figure>
  );
}
