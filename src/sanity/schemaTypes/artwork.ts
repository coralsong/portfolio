import { defineField, defineType } from "sanity";
import { PagesInput } from "../components/PagesInput";
import { FRIDGE_SPOTS } from "../../components/fridge/items";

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
      description: "Main image. Optional for books: the first page is used instead.",
      options: { hotspot: true },
      validation: (r) =>
        r.custom((value, ctx) => {
          const pages = (ctx.document as { pages?: unknown[] } | undefined)?.pages;
          return value || (pages && pages.length > 0) ? true : "Add an image, or pages for a book.";
        }),
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "string",
          description: "A short description of the image for screen readers.",
        }),
      ],
    }),
    defineField({
      name: "pages",
      title: "Book pages",
      type: "array",
      description:
        "For books: use Upload pages (select every page image at once) or Upload PDF. First page = cover. Single pages are " +
        "shown as spreads like a printed book; images that are already spreads (wider than tall) are split automatically.",
      of: [{ type: "image" }],
      options: { layout: "grid" },
      components: { input: PagesInput },
    }),
    defineField({ name: "year", type: "number" }),
    defineField({ name: "medium", type: "string", description: "e.g. Oil on canvas" }),
    defineField({ name: "dimensions", type: "string", description: "e.g. 60 × 80 cm" }),
    defineField({ name: "description", type: "text", rows: 5 }),
    defineField({
      name: "fridgeItem",
      title: "Fridge item",
      type: "string",
      description: "Which item in the fridge this artwork is. Leave empty to keep it out of the fridge.",
      options: {
        list: FRIDGE_SPOTS.map((s) => ({ title: `${s.name} (${s.where})`, value: s.id })),
        layout: "radio",
      },
      // one artwork per item
      validation: (r) =>
        r.custom(async (value, ctx) => {
          if (!value || !ctx.document) return true;
          const id = ctx.document._id.replace(/^drafts\./, "");
          const other = await ctx
            .getClient({ apiVersion: "2026-11-01" })
            .fetch<string | null>(
              `*[_type == "artwork" && fridgeItem == $value && !(_id in [$id, "drafts." + $id])][0].title`,
              { value, id },
            );
          return other ? `"${other}" is already this item. Pick another one.` : true;
        }),
    }),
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
