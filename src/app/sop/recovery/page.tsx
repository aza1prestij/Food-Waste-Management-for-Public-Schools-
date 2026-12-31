import { PhoneShell } from "@/components/shells";
import { getSession } from "@/server/auth";
import { param } from "@/server/context";

export const metadata = { title: "Where can food waste go?" };

type Option = {
  key: string;
  when: string;
  name: string;
  what: string;
  steps: string[];
  watch: string;
  record: string;
};

// Sources are listed at the foot of the page. Keep each option to one screen.
const OPTIONS: Option[] = [
  {
    key: "compost",
    when: "Raw peels and trimmings, and we have a garden",
    name: "Aerobic compost",
    what: "Raw peels and dry leaves break down with air into compost for the school garden. Allow about 3 to 5 months.",
    steps: [
      "Put a bin with a lid outside, away from where food is prepared.",
      "Add 2 to 3 buckets of dry leaves for every bucket of raw peels. Finish with a layer of leaves.",
      "Turn it once a week. It should feel like a wrung-out sponge.",
      "When no food is visible, let it rest for 4 weeks, then use it in the garden.",
    ],
    watch:
      "Use raw vegetable and fruit peels and trimmings. Keep out meat, fish, bones, dairy and oily food, and most cooked leftovers, because they attract animals. Use one of the choices below for those. If it smells, add dry leaves and turn it.",
    record: "Aerobic compost",
  },
  {
    key: "bokashi",
    when: "Post-consumer (plate) waste and cooked food, small amounts",
    name: "Bokashi bin",
    what: "Cooked food, meat and dairy ferment in a sealed bin with bokashi bran, then finish breaking down in soil. Allow about 5 to 6 weeks after the bin is full.",
    steps: [
      "Drain off soup, gravy and drinks first.",
      "Add food and bokashi bran in layers. Press it down and close the lid tightly.",
      "Drain the liquid from the tap every few days.",
      "When the bin is full, keep it closed for 2 weeks.",
      "Bury it 20 to 30 cm deep. Wait 3 to 4 weeks before planting there.",
    ],
    watch:
      "You need some soil to bury it in, and enough bins to fill one while another ferments. Start with a small part of the plate waste, and send the rest for collection.",
    record: "Other, and write \"Bokashi\" in the notes. The app does not count it as diverted from landfill yet",
  },
  {
    key: "bsfl",
    when: "All food waste, and we have a trained partner",
    name: "BSFL (black soldier fly larvae)",
    what: "Larvae eat the food waste in about 12 days. They become animal feed, and what is left can become fertiliser.",
    steps: [
      "Find a partner first: SWCorp, a university or a larvae farm.",
      "Agree who collects the waste, how often, and who takes the larvae.",
      "Keep plastic, detergent and other chemicals out of the food bin.",
      "Start with a small trial before adding more waste.",
    ],
    watch:
      "Larvae need trained daily care and odour control. Malaysian experts favour shared state facilities over a unit in every school. Compost the leftover residue before using it on plants.",
    record: "BSFL",
  },
  {
    key: "collection",
    when: "Little space, or a lot of cooked food",
    name: "Separate collection",
    what: "A contractor takes your food waste to be composted or turned into biogas. Not every area has this service yet.",
    steps: [
      "Ask SWCorp or your local council (PBT) if food waste is collected separately in your area.",
      "Agree the collection days and the bin or bag colour.",
      "Keep the bin closed, and wash it every day.",
      "Ask where the waste goes, so you can record it correctly.",
    ],
    watch: "Check that your sorted food waste is not mixed with other rubbish in the truck.",
    record: "Aerobic compost if it is composted, Landfill bin if it goes to landfill, or Other if it goes to biogas or you don't know",
  },
];

const SOURCES: { text: string; href?: string }[] = [
  { text: "US EPA, Composting at Home (mix, time, what to keep out)", href: "https://www.epa.gov/recycle/composting-home" },
  {
    text: "NSW Department of Education (2025), Guide to Composting (weekly turning)",
    href: "https://www.schoolinfrastructure.nsw.gov.au/content/dam/infrastructure/general/solving-organic-waste/program-resources/school-resources/practical-support/A_guide_to_composting.pdf",
  },
  {
    text: "Eawag, Black Soldier Fly Biowaste Processing, 2nd ed. (12 days, clean waste, residue)",
    href: "https://www.eawag.ch/fileadmin/Domain1/Abteilungen/sandec/schwerpunkte/swm/Practical_knowhow_on_BSF/BSF_Biowaste_Processing_2nd_Edition_LR.pdf",
  },
  {
    text: "Washington State University Extension, Bokashi Composting (cooked food, draining, burying)",
    href: "https://extension.wsu.edu/kitsap/bokashi-composting/",
  },
  {
    text: "Mohd Asrul et al., Bokashi composting in boarding schools, Universiti Sains Islam Malaysia (2 weeks closed, 3 weeks buried)",
    href: "https://oarep.usim.edu.my/handle/123456789/16522",
  },
  { text: "Mustapa et al. (2025), MAEH Journal of Environmental Health 7(1), 6–12 (shared facilities)" },
  {
    text: "Kasavan et al. (2021), Malaysian Journal of Society and Space 17(2), 52–64 (keeping sorted waste apart)",
    href: "https://doi.org/10.17576/geo-2021-1702-05",
  },
];

const BACK: Record<string, string> = { compost: "/diversion" };

// Public like the weighing guide: general advice only, no school data.
export default async function RecoveryGuidePage({ searchParams }: PageProps<"/sop/recovery">) {
  const from = param((await searchParams).from) ?? "";
  const session = await getSession().catch(() => null);
  return (
    <PhoneShell
      title="Where can food waste go?"
      subtitle="Raw peels and cooked food differ"
      back={(session && BACK[from]) || "/sop"}
      tab={session ? "guide" : undefined}
    >
      <p className="text-sm text-muted-2">
        Wasting less comes first. For what is left, <strong>tap the line that fits your food waste.</strong>
      </p>

      {OPTIONS.map((o) => (
        <details key={o.key} name="recovery" className="group card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">{o.when}</span>
              <span className="block text-sm font-semibold text-brand">{o.name}</span>
            </span>
            <span aria-hidden className="text-xl text-muted transition-transform group-open:rotate-90">
              ›
            </span>
          </summary>
          <p className="mt-3 text-sm text-muted-2">{o.what}</p>
          <h2 className="mt-4 text-sm font-semibold">How to start</h2>
          <ol className="mt-2 flex flex-col gap-2.5">
            {o.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm">
                <span className="flex size-6 flex-none items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                  {i + 1}
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <div className="alert-warn mt-4 text-sm">
            <strong>Take care:</strong> {o.watch}
          </div>
          <p className="mt-3 text-sm">
            <strong>In the daily entry, choose:</strong> {o.record}.
          </p>
        </details>
      ))}

      <p className="alert-ok">
        <strong>Not ready yet?</strong> Keep sorting and weighing, and choose &ldquo;Landfill bin&rdquo; in the daily
        entry. Ask SWCorp about training before you start.
      </p>

      <details className="text-xs text-muted">
        <summary className="min-h-8 cursor-pointer font-semibold">Where this advice comes from</summary>
        <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-5">
          {SOURCES.map((s) => (
            <li key={s.text}>
              {s.href ? (
                <a href={s.href} target="_blank" rel="noreferrer">
                  {s.text}
                </a>
              ) : (
                s.text
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2">Other steps are practical suggestions for the pilot. This page does not replace hands-on training.</p>
      </details>
    </PhoneShell>
  );
}
