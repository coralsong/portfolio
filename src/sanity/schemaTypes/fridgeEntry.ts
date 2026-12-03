import { defineArrayMember, defineField, defineType } from "sanity";

/** One post in the fridge archive: a date and one or more photos of the real fridge. */
export const fridgeEntry = defineType({
  name: "fridgeEntry",
  title: "Fridge archive post",
  type: "document",
  fields: [
    defineField({
      name: "date",
      type: "date",
      description: "When the photos were taken.",
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "photos",
      type: "array",
      description: "Drag several photos in at once to upload them together.",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", title: "Alt text", type: "string" })],
        }),
      ],
      options: { layout: "grid" },
      validation: (r) => r.required().min(1),
    }),
    defineField({ name: "note", type: "text", rows: 3, description: "Optional caption for this post." }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { date: "date", media: "photos.0", count: "photos" },
    prepare: ({ date, media, count }) => ({
      title: date ?? "Undated",
      subtitle: Array.isArray(count) ? `${count.length} photo${count.length === 1 ? "" : "s"}` : undefined,
      media,
    }),
  },
});
