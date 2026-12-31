import type { Metadata } from "next";
import FridgeViewer from "@/components/fridge/FridgeViewer";
import { FRIDGE_SPOTS, isFridgeKind, placeholderItem, type FridgeItem } from "@/components/fridge/items";
import { getArtworks, getSettings } from "@/sanity/fetch";
import type { ArtworkSummary } from "@/sanity/types";

export const metadata: Metadata = { title: "Fridge" };

// The 3D fridge: every item in it is a way into an artwork.
export default async function FridgePage() {
  // Each item in the fridge is one spot ("yogurt-1", "chicken-3", …). An artwork takes the
  // spot picked in its "Fridge item" field and the item links to its page; spots nobody has
  // taken link to "coming soon". Artworks without a spot aren't in the fridge.
  const [artworks, settings] = await Promise.all([getArtworks(), getSettings()]);
  const taken = new Map<string, ArtworkSummary>();
  const legacy: ArtworkSummary[] = []; // older values name just the food ("rootbeer")
  for (const a of artworks) {
    if (!a.fridgeItem) continue;
    if (isFridgeKind(a.fridgeItem)) legacy.push(a);
    else if (!taken.has(a.fridgeItem)) taken.set(a.fridgeItem, a); // first in display order wins
  }
  for (const a of legacy) {
    const free = FRIDGE_SPOTS.find((s) => s.kind === a.fridgeItem && !taken.has(s.id));
    if (free) taken.set(free.id, a);
  }

  const items: FridgeItem[] = FRIDGE_SPOTS.map((spot) => {
    const a = taken.get(spot.id);
    if (!a) return placeholderItem(spot);
    return {
      id: a._id,
      title: a.title,
      subtitle: a.year ? String(a.year) : undefined,
      href: `/work/${a.slug}`,
      kind: spot.kind,
    };
  });

  return <FridgeViewer items={items} name={settings.name || "Coral Song"} />;
}
