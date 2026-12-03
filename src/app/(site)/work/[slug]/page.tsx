import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtworkImage } from "@/components/ArtworkImage";
import { BookViewer } from "@/components/BookViewer";
import { getArtwork, getArtworkSlugs } from "@/sanity/fetch";

export async function generateStaticParams() {
  const slugs = await getArtworkSlugs();
  // Cache Components requires at least one entry; the placeholder 404s.
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const art = await getArtwork((await params).slug);
  return art ? { title: art.title } : {};
}

export default async function ArtworkPage({ params }: PageProps<"/work/[slug]">) {
  const art = await getArtwork((await params).slug);
  if (!art) notFound();

  const details = [art.medium, art.dimensions, art.year].filter(Boolean);

  // Books: page viewer across the full width, details underneath
  if (art.pages?.length) {
    return (
      <article className="pt-8 md:pt-12">
        <BookViewer images={art.pages} title={art.title} />
        <div className="mt-10 grid gap-4 md:grid-cols-[16rem_1fr] md:gap-10">
          <div>
            <h1 className="font-medium">{art.title}</h1>
            {details.length > 0 && (
              <p className="text-muted">
                {details.map((d, i) => (
                  <span key={i} className="block">{d}</span>
                ))}
              </p>
            )}
          </div>
          <div>
            {art.description && <p className="max-w-xl whitespace-pre-line">{art.description}</p>}
            <Link href="/" className="mt-8 inline-block hover:underline underline-offset-2">
              ← Back
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="grid gap-6 pt-8 md:grid-cols-[1fr_16rem] md:gap-10 md:pt-16">
      <ArtworkImage
        image={art.image}
        alt={art.title}
        sizes="(min-width: 768px) 75vw, 100vw"
        preload
        className="h-auto max-h-[85dvh] w-full object-contain object-left-top"
      />
      <div className="md:sticky md:top-6 md:self-start">
        <h1 className="font-medium">{art.title}</h1>
        {details.length > 0 && (
          <p className="text-muted">
            {details.map((d, i) => (
              <span key={i} className="block">{d}</span>
            ))}
          </p>
        )}
        {art.description && <p className="mt-4 whitespace-pre-line">{art.description}</p>}
        <Link href="/" className="mt-8 inline-block hover:underline underline-offset-2">
          ← Back
        </Link>
      </div>
    </article>
  );
}
