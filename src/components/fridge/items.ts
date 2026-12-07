/**
 * One thing in the fridge = one artwork.
 * `href` is where clicking it goes: the artwork's page, or a "coming soon" page for an
 * empty spot.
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
 * Every food in the fridge and how many of it there are (`count`). Each one is its own
 * spot (see FRIDGE_SPOTS) that one artwork can take; empty spots link to "coming soon".
 * The yogurt stack has room for up to 6 cups if `count` goes up.
 */
export const FRIDGE_KINDS = {
  yogurt: { name: "Yogurt", where: "shelf, stacked on the left", count: 2 },
  kimchi: { name: "Kimchi", where: "shelf, front", count: 1 },
  pitcher: { name: "Water pitcher", where: "shelf, back right", count: 1 },
  milk: { name: "Milk", where: "door bin", count: 1 },
  rootbeer: { name: "Root beer", where: "door can rack, bottom", count: 2 },
  grape: { name: "Grape soda", where: "door can rack, top", count: 2 },
  icecream: { name: "Ice cream", where: "freezer", count: 1 },
  acai: { name: "Açaí bowl", where: "freezer, next to the ice cream", count: 1 },
  chicken: { name: "Chicken meal", where: "freezer, stack at the back right", count: 3 },
} as const;

export type FridgeKind = keyof typeof FRIDGE_KINDS;

export const isFridgeKind = (k: string): k is FridgeKind => k in FRIDGE_KINDS;

/**
 * Every single item in the fridge, in the order they fill the fridge: "yogurt-1",
 * "yogurt-2", "kimchi-1", … An artwork's "Fridge item" field stores one of these ids.
 */
export type FridgeSpot = { id: string; kind: FridgeKind; name: string; where: string };

export const FRIDGE_SPOTS: FridgeSpot[] = (Object.keys(FRIDGE_KINDS) as FridgeKind[]).flatMap((kind) => {
  const k = FRIDGE_KINDS[kind];
  return Array.from({ length: k.count }, (_, i) => ({
    id: `${kind}-${i + 1}`,
    kind,
    name: k.count > 1 ? `${k.name} ${i + 1}` : k.name,
    where: k.where,
  }));
});

/** Placeholder for a spot no artwork has taken yet; it links to a "coming soon" page. */
export const placeholderItem = (spot: FridgeSpot): FridgeItem => ({
  id: `placeholder-${spot.id}`,
  kind: spot.kind,
  title: "Untitled",
  subtitle: "Coming soon",
  href: `/work/coming-soon/${spot.kind}`,
});

/** All items of one kind, in the order they fill the fridge's spots. */
export const ofKind = (items: FridgeItem[], kind: FridgeKind) =>
  items.filter((i) => (i.kind ?? "yogurt") === kind).slice(0, FRIDGE_KINDS[kind].count);
