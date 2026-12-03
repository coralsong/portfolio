/**
 * One thing in the fridge = one artwork.
 * `href` is where clicking it goes (the artwork's page). Items without an href are placeholders.
 */
export type FridgeItem = {
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
  /** Which grocery item represents it in the fridge. */
  kind?: FridgeKind;
};

export type FridgeKind = "yogurt" | "icecream";

/** Minimum number of each item shown; missing ones are filled with placeholders. */
export const MIN_PER_KIND: Record<FridgeKind, number> = { yogurt: 2, icecream: 1 };

/** Placeholder items (not clickable) to pad the fridge out to `count`. */
export function placeholderItems(count: number, kind: FridgeKind): FridgeItem[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    id: `placeholder-${kind}-${i + 1}`,
    kind,
    title: "Untitled",
    subtitle: "Coming soon",
  }));
}
