import { defineField, defineType } from "sanity";

/** One entry on /sandbox: a question I asked and the notes from working it out. */
export const sandboxEntry = defineType({
  name: "sandboxEntry",
  title: "Sandbox entry",
  type: "document",
  fields: [
    defineField({
      name: "question",
      type: "string",
      description: "The thing you're wondering about.",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "date",
      type: "date",
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "notes",
      type: "text",
      rows: 10,
      description: "How you went about it: what you found, what changed your mind, what's still open.",
    }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "question", subtitle: "date" } },
});
