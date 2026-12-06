"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { FRIDGE_KINDS } from "./src/components/fridge/items";
import { schemaTypes } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

// The Studio runs in two places: embedded in the Next.js site at /studio, and
// hosted by Sanity at coralsong.sanity.studio (`npx sanity deploy`). The hosted
// build can't read NEXT_PUBLIC_* env vars, so it falls back to these values.
// The project ID is public, not a secret.
const isEmbedded = Boolean(process.env.NEXT_PUBLIC_SANITY_PROJECT_ID);

export default defineConfig({
  basePath: isEmbedded ? "/studio" : "/",
  projectId: projectId || "vdj59ofu",
  dataset,
  title: "Coral Song",
  schema: {
    types: schemaTypes,
    // Hide "settings" from the "create new" menu; it's a single document.
    templates: (templates) => [
      ...templates.filter((t) => t.schemaType !== "settings"),
      // "New artwork" inside a Fridge items list starts with that food already picked
      ...Object.entries(FRIDGE_KINDS).map(([kind, k]) => ({
        id: `artwork-as-${kind}`,
        title: `Artwork (${k.name})`,
        schemaType: "artwork",
        value: { fridgeItem: kind },
      })),
    ],
  },
  document: {
    // keep the global "create new" menu to one plain "Artwork" entry
    newDocumentOptions: (prev, { creationContext }) =>
      creationContext.type === "global" ? prev.filter((t) => !t.templateId.startsWith("artwork-as-")) : prev,
    actions: (actions, { schemaType }) =>
      schemaType === "settings"
        ? actions.filter(({ action }) => action !== "duplicate" && action !== "delete")
        : actions,
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
});
