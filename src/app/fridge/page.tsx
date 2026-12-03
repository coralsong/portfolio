import type { Metadata } from "next";
import FridgeViewer from "@/components/fridge/FridgeViewer";
import { MIN_PER_KIND, placeholderItems, type FridgeItem, type FridgeKind } from "@/components/fridge/items";
import { getArtworks, getSettings } from "@/sanity/fetch";

export const metadata: Metadata = { title: "Fridge" };

export default async function FridgePage() {
  // Every artwork in the Studio becomes one item in the fridge, linking to its page.
  // Its "Fridge item" field picks what it appears as (yogurt by default).
  const [artworks, settings] = await Promise.all([getArtworks(), getSettings()]);
  const items: FridgeItem[] = artworks.map((a) => ({
    id: a._id,
    title: a.title,
    subtitle: a.year ? String(a.year) : undefined,
    href: `/work/${a.slug}`,
    kind: a.fridgeItem ?? "yogurt",
  }));
  // pad each kind with placeholders so the fridge doesn't look empty while the portfolio is small
  for (const kind of Object.keys(MIN_PER_KIND) as FridgeKind[]) {
    const have = items.filter((i) => i.kind === kind).length;
    items.push(...placeholderItems(MIN_PER_KIND[kind] - have, kind));
  }

  return <FridgeViewer items={items} name={settings.name || "Coral Song"} />;
}
