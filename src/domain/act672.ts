// Solid Waste and Public Cleansing Management Act 2002 (Act 672): source separation is
// mandatory in the states and federal territories that adopted it (SWCorp).
// TODO(verify): check against the current SWCorp list before release (BRIEF.md §6.2).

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
