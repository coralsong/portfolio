import Link from "next/link";
import { ArtworkImage } from "@/components/ArtworkImage";
import { getArtworks } from "@/sanity/fetch";
import { isSanityConfigured } from "@/sanity/env";

export const metadata = { title: "Work" };

export default async function WorkPage() {
  const artworks = await getArtworks();

  if (artworks.length === 0) {
    return (
      <p className="max-w-md pt-24 text-muted">
        {isSanityConfigured ? (
          <>No artworks yet. Add some in the <Link href="/studio" className="underline">Studio</Link>.</>
        ) : (
          <>Connect Sanity to start adding work. See the README for setup steps.</>
        )}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-12 pt-8 sm:grid-cols-2 lg:grid-cols-3 md:pt-16">
      {artworks.map((art, i) => (
        <li key={art._id}>
          <Link href={`/work/${art.slug}`} className="group block">
            <ArtworkImage
              image={art.image}
              alt={art.title}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              preload={i < 3}
              className="h-auto w-full"
            />
            <p className="mt-2">
              <span className="group-hover:underline underline-offset-2">{art.title}</span>
              {art.year && <span className="text-muted">, {art.year}</span>}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
