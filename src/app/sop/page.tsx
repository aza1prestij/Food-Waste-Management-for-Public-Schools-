import Link from "next/link";
import { PhoneShell } from "@/components/shells";
import { ACT_672_STATES } from "@/domain/act672";
import { getSession } from "@/server/auth";

export const metadata = { title: "Weighing guide" };

const STEPS: [string, string][] = [
  ["Set out two bins:", "one for the kitchen, one for plates. No packaging. Strain off soup and drinks."],
  ["Put a small tub beside each bin.", "Peels, bones and shells go in the tub. All other food goes in the bin."],
  ["Zero the scale", "with the empty bin and tub on it."],
  ["Weigh the kitchen bin with its tub", "once the last meal is served. This is pre-consumer (kitchen) waste."],
  ["Weigh the plate bin with its tub", "after the final break. This is post-consumer (plate) waste."],
  ["Weigh the two tubs on their own.", "Zero the scale with two empty tubs first. This is unavoidable waste."],
  ["Log the three weights", "in kg before emptying. The app works out the avoidable waste for you."],
];

// Worked example: 4.6 + 5.1 = 9.7 kg in all, 3.5 + 1.2 = 4.7 kg in the tubs, 5.0 kg avoidable.
const EXAMPLES: { bin: string; from: string; food: string; tub: string }[] = [
  { bin: "Kitchen bin", from: "Pre-consumer: before serving", food: "Unserved rice, spoiled vegetables", tub: "Onion skins, eggshells, fish bones" },
  { bin: "Plate bin", from: "Post-consumer: after eating", food: "Leftover rice, vegetables, chicken", tub: "Chicken bones, banana skins" },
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
        <p className="mt-3 text-sm text-muted-2">
          Do all seven steps every day. If there were no peels, bones or shells, enter 0.
        </p>
      </section>

      <section className="card scroll-mt-4" id="sort">
        <h2 className="text-[15px] font-semibold">Which bin? Which tub?</h2>
        <p className="mt-2 text-sm text-muted-2">
          Ask two questions. <strong>Where did it come from?</strong> That picks the bin.{" "}
          <strong>Could someone have eaten it?</strong> If not, it goes in the tub.
        </p>
        <table className="mt-3 w-full table-fixed border-separate border-spacing-1 text-left text-[13px]">
          <thead>
            <tr>
              <th scope="col" className="w-[26%]">
                <span className="sr-only">Bin</span>
              </th>
              <th scope="col" className="rounded-lg bg-brand-soft p-2 align-top">
                In the bin
                <span className="block font-normal text-muted-2">Could have been eaten = avoidable</span>
              </th>
              <th scope="col" className="rounded-lg bg-canvas p-2 align-top">
                In the tub
                <span className="block font-normal text-muted-2">Can&apos;t be eaten = unavoidable</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLES.map((x) => (
              <tr key={x.bin}>
                <th scope="row" className="p-1 align-top">
                  {x.bin}
                  <span className="block font-normal text-muted-2">{x.from}</span>
                </th>
                <td className="rounded-lg bg-brand-soft p-2 align-top">{x.food}</td>
                <td className="rounded-lg bg-canvas p-2 align-top">{x.tub}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-muted-2">
          <strong>So post-consumer (plate) waste is not the same as avoidable waste.</strong> Plate waste says where it came from. It
          holds both: the leftover rice is avoidable, the chicken bone is not. Spoiled food is avoidable too, because it
          could have been eaten earlier.
        </p>
      </section>

      <section className="card">
        <h2 className="text-[15px] font-semibold">Example</h2>
        <dl className="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm">
          <dt>Kitchen bin with its tub</dt>
          <dd className="text-right">4.6 kg</dd>
          <dt>Plate bin with its tub</dt>
          <dd className="text-right">+ 5.1 kg</dd>
          <dt className="border-t border-line pt-1.5 font-semibold">Total food waste</dt>
          <dd className="border-t border-line pt-1.5 text-right font-semibold">9.7 kg</dd>
          <dt>
            The two tubs (unavoidable waste)
            <span className="block font-sans text-xs font-normal text-muted-2">Kitchen tub 3.5 + plate tub 1.2</span>
          </dt>
          <dd className="text-right">− 4.7 kg</dd>
          <dt className="border-t border-line pt-1.5 font-semibold">Avoidable waste</dt>
          <dd className="border-t border-line pt-1.5 text-right font-semibold">5.0 kg</dd>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Example numbers. Weighing pre-consumer (kitchen) and post-consumer (plate) waste, then splitting out what could have been eaten, follows the
          study of ten Hulu Selangor school canteens (Kasavan et al., 2021). The small tubs are our practical suggestion.
        </p>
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
