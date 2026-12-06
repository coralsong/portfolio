import type { StructureResolver } from "sanity/structure";
import { FRIDGE_KINDS, type FridgeKind } from "../components/fridge/items";
import { apiVersion } from "./env";

// "Fridge items" lists every food currently in the 3D fridge (from FRIDGE_KINDS, so it
// stays in sync with the code). Opening one shows the artworks that appear as that food;
// artworks with no choice set appear as yogurt, same as on the site.
const fridgeItems = (S: Parameters<StructureResolver>[0]) =>
  S.listItem()
    .title("Fridge items")
    .id("fridgeItems")
    .child(
      S.list()
        .title("Fridge items")
        .items(
          (Object.entries(FRIDGE_KINDS) as [FridgeKind, (typeof FRIDGE_KINDS)[FridgeKind]][]).map(([kind, k]) =>
            S.listItem()
              .title(k.name)
              .id(kind)
              .child(
                S.documentList()
                  .title(`${k.name} · ${k.where}${k.slots > 1 ? ` · up to ${k.slots}` : ""}`)
                  .schemaType("artwork")
                  .apiVersion(apiVersion)
                  .filter('_type == "artwork" && coalesce(fridgeItem, "yogurt") == $kind')
                  .params({ kind })
                  .initialValueTemplates([S.initialValueTemplateItem(`artwork-as-${kind}`)]),
              ),
          ),
        ),
    );

// "Site settings" is a single document, so it opens directly instead of as a list.
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.documentTypeListItem("artwork").title("Artworks"),
      fridgeItems(S),
      S.documentTypeListItem("fridgeEntry").title("Fridge archive"),
      S.divider(),
      S.listItem()
        .title("Site settings")
        .id("settings")
        .child(S.document().schemaType("settings").documentId("settings")),
    ]);
