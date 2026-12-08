import { defineQuery } from "next-sanity";

// books may have no main image; fall back to their first page
const image = /* groq */ `"image": coalesce(image, pages[0]){ ..., alt, asset->{ _id, url, metadata{ lqip, dimensions } } }`;
const pages = /* groq */ `"pages": pages[]{ asset->{ _id, url, metadata{ lqip, dimensions } } }`;

export const artworksQuery = defineQuery(`
  *[_type == "artwork" && defined(slug.current)]
    | order(coalesce(order, 9999) asc, year desc, _createdAt desc) {
    _id, title, "slug": slug.current, year, fridgeItem, ${image}
  }
`);

export const artworkQuery = defineQuery(`
  *[_type == "artwork" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, year, medium, dimensions, description, ${image}, ${pages}
  }
`);

export const artworkSlugsQuery = defineQuery(`
  *[_type == "artwork" && defined(slug.current)].slug.current
`);

export const settingsQuery = defineQuery(`
  *[_type == "settings"][0] { name, about, email, links[]{ label, url } }
`);

export const fridgeEntriesQuery = defineQuery(`
  *[_type == "fridgeEntry" && count(photos) > 0] | order(date desc, _createdAt desc) {
    _id, date, note, "photos": photos[]{ ..., alt, asset->{ _id, url, metadata{ lqip, dimensions } } }
  }
`);

export const sandboxEntriesQuery = defineQuery(`
  *[_type == "sandboxEntry" && defined(question)] | order(date desc, _createdAt desc) {
    _id, question, date, notes
  }
`);
