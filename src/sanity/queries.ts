import { defineQuery } from "next-sanity";

const image = /* groq */ `image{ ..., alt, asset->{ _id, url, metadata{ lqip, dimensions } } }`;

export const artworksQuery = defineQuery(`
  *[_type == "artwork" && defined(slug.current)]
    | order(coalesce(order, 9999) asc, year desc, _createdAt desc) {
    _id, title, "slug": slug.current, year, ${image}
  }
`);

export const artworkQuery = defineQuery(`
  *[_type == "artwork" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, year, medium, dimensions, description, ${image}
  }
`);

export const artworkSlugsQuery = defineQuery(`
  *[_type == "artwork" && defined(slug.current)].slug.current
`);

export const settingsQuery = defineQuery(`
  *[_type == "settings"][0] { name, about, email, links[]{ label, url } }
`);
