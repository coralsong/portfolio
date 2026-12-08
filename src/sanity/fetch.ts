import { cacheLife, cacheTag } from "next/cache";
import { client } from "./client";
import { artworkQuery, artworkSlugsQuery, artworksQuery, fridgeEntriesQuery, sandboxEntriesQuery, settingsQuery } from "./queries";
import type { Artwork, ArtworkSummary, FridgeEntry, SandboxEntry, Settings } from "./types";

// Cached on the server and refreshed in the background about once a minute,
// so new uploads in the Studio appear on the live site shortly after publishing.
async function sanityFetch<T>(query: string, params: Record<string, string> = {}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("sanity");
  if (!client) return null;
  return client.fetch<T>(query, params);
}

export async function getArtworks() {
  return (await sanityFetch<ArtworkSummary[]>(artworksQuery)) ?? [];
}

export async function getArtwork(slug: string) {
  return sanityFetch<Artwork | null>(artworkQuery, { slug });
}

export async function getArtworkSlugs() {
  return (await sanityFetch<string[]>(artworkSlugsQuery)) ?? [];
}

export async function getSettings() {
  return (await sanityFetch<Settings | null>(settingsQuery)) ?? {};
}

export async function getFridgeEntries() {
  return (await sanityFetch<FridgeEntry[]>(fridgeEntriesQuery)) ?? [];
}

export async function getSandboxEntries() {
  return (await sanityFetch<SandboxEntry[]>(sandboxEntriesQuery)) ?? [];
}
