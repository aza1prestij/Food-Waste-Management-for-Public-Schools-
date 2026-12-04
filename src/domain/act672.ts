// Solid Waste and Public Cleansing Management Act 2002 (Act 672): source separation is
// mandatory in the states and federal territories that adopted it (SWCorp).
// Checked 4 Dec 2026 against news reports (Bernama, NST, Jul–Oct 2026): these 8 have adopted the Act.
// The Cabinet approved extending it to Selangor in July 2026, phased across its 12 local authorities, and
// Selangor was preparing to adopt it as of Oct 2026. So each school's flag can be overridden in its profile.

export const ACT_672_STATES = [
  "Johor",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Kedah",
  "Perlis",
  "WP Kuala Lumpur",
  "WP Putrajaya",
] as const;

export const MALAYSIAN_STATES = [
  "Johor",
  "Kedah",
  "Kelantan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Perak",
  "Perlis",
  "Pulau Pinang",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
  "WP Kuala Lumpur",
  "WP Labuan",
  "WP Putrajaya",
] as const;

export type MalaysianState = (typeof MALAYSIAN_STATES)[number];

export function isAct672State(state: string): boolean {
  return (ACT_672_STATES as readonly string[]).includes(state);
}
