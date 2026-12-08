import type { StructureResolver } from "sanity/structure";
import { FRIDGE_SPOTS } from "../components/fridge/items";
import { apiVersion } from "./env";

// "Fridge items" lists every single item in the 3D fridge (from FRIDGE_SPOTS, so it stays
// in sync with the code): Yogurt 1, Yogurt 2, Kimchi, … Opening one shows the artwork that
// is that item, or lets you create one for it.
const fridgeItems = (S: Parameters<StructureResolver>[0]) =>
  S.listItem()
    .title("Fridge items")
    .id("fridgeItems")
    .child(
      S.list()
        .title("Fridge items")
        .items(
          FRIDGE_SPOTS.map((spot) =>
            S.listItem()
              .title(spot.name)
              .id(spot.id)
              .child(
                S.documentList()
                  .title(`${spot.name} · ${spot.where}`)
                  .schemaType("artwork")
                  .apiVersion(apiVersion)
                  .filter('_type == "artwork" && fridgeItem == $spot')
                  .params({ spot: spot.id })
                  .initialValueTemplates([S.initialValueTemplateItem(`artwork-as-${spot.id}`)]),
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
      S.documentTypeListItem("sandboxEntry").title("Sandbox"),
      S.divider(),
      S.listItem()
        .title("Site settings")
        .id("settings")
        .child(S.document().schemaType("settings").documentId("settings")),
    ]);
