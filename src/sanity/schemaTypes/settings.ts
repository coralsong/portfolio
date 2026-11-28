import { defineField, defineType } from "sanity";

export const settings = defineType({
  name: "settings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Your name", type: "string", description: "Shown in the top-left corner and browser tab." }),
    defineField({ name: "about", type: "text", rows: 8, description: "Shown on the About page." }),
    defineField({ name: "email", type: "string" }),
    defineField({
      name: "links",
      type: "array",
      description: "e.g. Instagram, Are.na",
      of: [
        {
          type: "object",
          fields: [
            defineField({ name: "label", type: "string", validation: (r) => r.required() }),
            defineField({ name: "url", type: "url", validation: (r) => r.required() }),
          ],
        },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
