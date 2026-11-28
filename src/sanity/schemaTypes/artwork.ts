import { defineField, defineType } from "sanity";

export const artwork = defineType({
  name: "artwork",
  title: "Artwork",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      description: "Used in the URL, e.g. /work/untitled-1. Click Generate.",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "image",
      type: "image",
      options: { hotspot: true },
      validation: (r) => r.required(),
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "string",
          description: "A short description of the image for screen readers.",
        }),
      ],
    }),
    defineField({ name: "year", type: "number" }),
    defineField({ name: "medium", type: "string", description: "e.g. Oil on canvas" }),
    defineField({ name: "dimensions", type: "string", description: "e.g. 60 × 80 cm" }),
    defineField({ name: "description", type: "text", rows: 5 }),
    defineField({
      name: "order",
      type: "number",
      description: "Optional. Lower numbers appear first on the home page.",
    }),
  ],
  orderings: [
    { title: "Display order", name: "orderAsc", by: [{ field: "order", direction: "asc" }] },
    { title: "Year, newest", name: "yearDesc", by: [{ field: "year", direction: "desc" }] },
  ],
  preview: {
    select: { title: "title", year: "year", media: "image" },
    prepare: ({ title, year, media }) => ({ title, subtitle: year ? String(year) : undefined, media }),
  },
});
