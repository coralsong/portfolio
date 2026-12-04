import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FRIDGE_KINDS, isFridgeKind } from "@/components/fridge/items";

/*
  Where a fridge item goes before an artwork is assigned to it. Once an artwork in the
  Studio picks that item ("Fridge item"), the item links to the artwork instead.
*/

export function generateStaticParams() {
  return Object.keys(FRIDGE_KINDS).map((kind) => ({ kind }));
}

export const metadata: Metadata = { title: "Coming soon" };

export default async function ComingSoonPage({ params }: PageProps<"/work/coming-soon/[kind]">) {
  const { kind } = await params;
  if (!isFridgeKind(kind)) notFound();

  return (
    <article className="pt-8 md:pt-16">
      <h1 className="font-medium">Untitled</h1>
      <p className="text-muted">{FRIDGE_KINDS[kind].name}</p>
      <p className="mt-4">Coming soon.</p>
      <Link href="/fridge" className="mt-8 inline-block hover:underline underline-offset-2">
        ← Back to the fridge
      </Link>
    </article>
  );
}
