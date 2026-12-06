/**
 * One thing in the fridge = one artwork.
 * `href` is where clicking it goes: the artwork's page, or a "coming soon" page for an
 * empty slot.
 */
export type FridgeItem = {
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
  /** Which grocery item represents it in the fridge. */
  kind?: FridgeKind;
};

/**
 * Every food in the fridge. `slots` = how many of it the fridge shows; `min` = how many are
 * always there (empty ones become "coming soon" placeholders). Also feeds the Studio's
 * "Fridge item" choice.
 */
export const FRIDGE_KINDS = {
  yogurt: { name: "Yogurt", where: "shelf, stacked on the left", slots: 6, min: 2 },
  kimchi: { name: "Kimchi", where: "shelf, front", slots: 1, min: 1 },
  pitcher: { name: "Water pitcher", where: "shelf, back right", slots: 1, min: 1 },
  milk: { name: "Milk", where: "door bin", slots: 1, min: 1 },
  rootbeer: { name: "Root beer", where: "door can rack, bottom", slots: 2, min: 2 },
  grape: { name: "Grape soda", where: "door can rack, top", slots: 2, min: 2 },
  icecream: { name: "Ice cream", where: "freezer", slots: 1, min: 1 },
  acai: { name: "Açaí bowl", where: "freezer, next to the ice cream", slots: 1, min: 1 },
  chicken: { name: "Chicken meals", where: "freezer, stack at the back right", slots: 1, min: 1 },
} as const;

export type FridgeKind = keyof typeof FRIDGE_KINDS;

export const isFridgeKind = (k: string): k is FridgeKind => k in FRIDGE_KINDS;

/** Placeholders that pad the fridge out to `count`; they link to a "coming soon" page. */
export function placeholderItems(count: number, kind: FridgeKind): FridgeItem[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    id: `placeholder-${kind}-${i + 1}`,
    kind,
    title: "Untitled",
    subtitle: "Coming soon",
    href: `/work/coming-soon/${kind}`,
  }));
}

/** All items of one kind, in the order they fill the fridge's slots. */
export const ofKind = (items: FridgeItem[], kind: FridgeKind) =>
  items.filter((i) => (i.kind ?? "yogurt") === kind).slice(0, FRIDGE_KINDS[kind].slots);
