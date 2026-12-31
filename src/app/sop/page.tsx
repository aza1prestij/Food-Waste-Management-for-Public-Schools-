import Link from "next/link";
import { PhoneShell } from "@/components/shells";
import { ACT_672_STATES } from "@/domain/act672";
import { getSession } from "@/server/auth";

export const metadata = { title: "Weighing guide" };

const STEPS: [string, string][] = [
  ["Sort first.", "Keep food apart from packaging and liquids, and kitchen waste apart from plate waste."],
  ["Zero the scale", "with the empty bin on it."],
  ["Weigh kitchen waste", "once the last meal is served."],
  ["Weigh plate waste", "after the final break, scraped into its own bin."],
  ["Weigh the avoidable waste", "in both bins: food that could have been eaten, without peels, bones or shells. Do this every day in the baseline, then once a week."],
  ["Read kg, not g.", "Round to one decimal place."],
  ["Log it", "before emptying the bins, with where it went."],
];

// The weighing protocol is public so people can read it before they are invited.
export default async function SopPage() {
  const session = await getSession().catch(() => null);
  return (
    <PhoneShell
      title="Weighing guide"
      subtitle="Daily canteen audit · direct-weighing protocol"
      back={session ? undefined : "/sign-in"}
      tab={session ? "guide" : undefined}
    >
      <section className="card">
        <h2 className="text-[15px] font-semibold">Every operating day</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {STEPS.map(([a, b], i) => (
            <li key={a} className="flex gap-3 text-sm">
              <span className="flex size-7 flex-none items-center justify-center rounded-full bg-brand-soft font-semibold text-brand">
                {i + 1}
              </span>
              <span>
                <strong>{a}</strong> {b}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Link href="/sop/recovery" className="card flex min-h-11 items-center gap-3 text-ink no-underline">
        <span className="flex-1">
          <span className="block text-[15px] font-semibold">After weighing: where can food waste go?</span>
          <span className="block text-sm text-muted-2">Compost, bokashi, BSFL or collection, and how to start</span>
        </span>
        <span aria-hidden className="text-xl text-muted">
          ›
        </span>
      </Link>

      <section className="card">
        <h2 className="text-[15px] font-semibold">The waste words we use</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-brand-soft p-3">
            <div className="font-semibold">Kitchen waste</div>
            <div className="text-muted-2">Trimmings, spoiled food and food not served or sold</div>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <div className="font-semibold">Plate waste</div>
            <div className="text-muted-2">Food left on plates and trays after eating</div>
          </div>
          <div className="rounded-xl bg-brand-soft p-3">
            <div className="font-semibold">Avoidable</div>
            <div className="text-muted-2">Food that could have been eaten, even if it has spoiled</div>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <div className="font-semibold">Unavoidable</div>
            <div className="text-muted-2">Peels, trimmings, bones and eggshells</div>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-2">
          <strong>Kitchen + plate = total food waste.</strong> Avoidable + unavoidable is the same total, split another
          way. Keep the kitchen and plate bins apart.
        </p>
        <p className="mt-2 text-xs text-muted">
          SWCorp also reports avoidable and non-avoidable food waste. It sometimes calls them edible and inedible.
        </p>
      </section>

      <section className="card">
        <h2 className="text-[15px] font-semibold">Source separation</h2>
        <p className="mt-2 text-sm text-muted-2">
          Mandatory under Act 672 in {ACT_672_STATES.join(", ")}. Selangor is adopting the Act in phases across its
          12 local councils, so ask your PBT whether it applies to your school yet. Either way, keep food waste in its
          own bin so it can be weighed and composted.
        </p>
      </section>

      <section className="card">
        <h2 className="text-[15px] font-semibold">Right-size portions</h2>
        <p className="mt-2 text-sm text-muted-2">
          Primary pupils need smaller rice portions than secondary pupils. Offer a &ldquo;small&rdquo; option and
          second helpings instead of one large plate.
        </p>
        <p className="mt-2 text-xs text-muted">
          For portion sizes, follow the KKM–KPM <em>Panduan Pengurusan Kantin Sekolah Sihat</em> and the serving-size
          appendix of KKM&apos;s <em>Modul Latihan Katering Sihat</em>.
        </p>
      </section>

      <section className="alert-ok">
        <strong>No signal at the canteen?</strong> Write the weights on the paper sheet and add them later from History.
      </section>
    </PhoneShell>
  );
}
