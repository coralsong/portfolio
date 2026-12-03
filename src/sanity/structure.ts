import type { StructureResolver } from "sanity/structure";

// "Site settings" is a single document, so it opens directly instead of as a list.
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.documentTypeListItem("artwork").title("Artworks"),
      S.documentTypeListItem("fridgeEntry").title("Fridge archive"),
      S.divider(),
      S.listItem()
        .title("Site settings")
        .id("settings")
        .child(S.document().schemaType("settings").documentId("settings")),
    ]);
