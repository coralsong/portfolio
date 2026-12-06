import FridgeViewer from "@/components/fridge/FridgeViewer";
import { FRIDGE_KINDS, isFridgeKind, placeholderItems, type FridgeItem, type FridgeKind } from "@/components/fridge/items";
import { getArtworks, getSettings } from "@/sanity/fetch";

// Home page: the fridge is the portfolio's navigation.
export default async function Home() {
  // Every artwork in the Studio becomes one item in the fridge, linking to its page.
  // Its "Fridge item" field picks what it appears as (yogurt by default).
  const [artworks, settings] = await Promise.all([getArtworks(), getSettings()]);
  const items: FridgeItem[] = artworks.map((a) => ({
    id: a._id,
    title: a.title,
    subtitle: a.year ? String(a.year) : undefined,
    href: `/work/${a.slug}`,
    kind: a.fridgeItem && isFridgeKind(a.fridgeItem) ? a.fridgeItem : "yogurt",
  }));
  // every food is always there: slots without an artwork yet link to "coming soon"
  for (const kind of Object.keys(FRIDGE_KINDS) as FridgeKind[]) {
    const have = items.filter((i) => i.kind === kind).length;
    items.push(...placeholderItems(FRIDGE_KINDS[kind].min - have, kind));
  }

  return <FridgeViewer items={items} name={settings.name || "Coral Song"} />;
}
