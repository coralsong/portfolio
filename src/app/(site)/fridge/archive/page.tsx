import type { Metadata } from "next";
import Link from "next/link";
import { ArtworkImage } from "@/components/ArtworkImage";
import { getFridgeEntries } from "@/sanity/fetch";

export const metadata: Metadata = { title: "Fridge archive" };

function formatDate(iso: string) {
  // dates are stored as YYYY-MM-DD; format without timezone shifts
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function FridgeArchivePage() {
  const entries = await getFridgeEntries();

  return (
    <div className="pt-8 md:pt-16">
      <div className="mb-10 flex items-baseline justify-between gap-4">
        <h1 className="font-medium">Fridge archive</h1>
        <Link href="/fridge" className="hover:underline underline-offset-2">
          ← Fridge
        </Link>
      </div>

      {entries.length === 0 ? (
        <p className="max-w-md text-muted">
          No photos yet. Add a post in the <Link href="/studio" className="underline">Studio</Link> under
          Fridge archive.
        </p>
      ) : (
        <div className="flex flex-col gap-16">
          {entries.map((entry) => (
            <section key={entry._id}>
              <div className="mb-4">
                <h2>
                  <time dateTime={entry.date}>{formatDate(entry.date)}</time>
                </h2>
                {entry.note && <p className="mt-1 max-w-xl whitespace-pre-line text-muted">{entry.note}</p>}
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {entry.photos.map((photo, i) => (
                  <li key={photo.asset?._id ?? i}>
                    <a href={photo.asset?.url} target="_blank" rel="noreferrer" className="block">
                      <ArtworkImage
                        image={photo}
                        alt={`Fridge, ${formatDate(entry.date)}`}
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="h-auto w-full"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
