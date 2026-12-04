// Units: exact integers in storage, kg / RM on screen (ARCHITECTURE.md §6.1, ADR-003).
// Branded types make it a compile error to pass kg where grams are expected.

export type Grams = number & { readonly __brand: "g" };
export type Sen = number & { readonly __brand: "sen" };

export const grams = (n: number): Grams => Math.round(n) as Grams;
export const sen = (n: number): Sen => Math.round(n) as Sen;

/** Convert a kg reading (up to 3 decimals) to integer grams. The only kg→g conversion in the app. */
export const kgToGrams = (kg: number): Grams => grams(kg * 1000);
export const gramsToKg = (g: Grams | number): number => g / 1000;

export const rmToSen = (rm: number): Sen => sen(rm * 100);
export const senToRm = (s: Sen | number): number => s / 100;

/** Safe division: null instead of Infinity / NaN (ARCHITECTURE.md §6.2). */
export function ratio(numerator: number, denominator: number | null | undefined): number | null {
  if (denominator === null || denominator === undefined || denominator === 0) return null;
  return numerator / denominator;
}
