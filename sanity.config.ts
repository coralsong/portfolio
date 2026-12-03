"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { schemaTypes } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

export default defineConfig({
  basePath: "/studio",
  projectId,
  dataset,
  title: "Coral Song",
  schema: {
    types: schemaTypes,
    // Hide "settings" from the "create new" menu; it's a single document.
    templates: (templates) => templates.filter((t) => t.schemaType !== "settings"),
  },
  document: {
    actions: (actions, { schemaType }) =>
      schemaType === "settings"
        ? actions.filter(({ action }) => action !== "duplicate" && action !== "delete")
        : actions,
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
});
