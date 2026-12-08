import type { Metadata } from "next";
import Link from "next/link";
import { getSandboxEntries } from "@/sanity/fetch";

export const metadata: Metadata = { title: "Sandbox" };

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

export default async function SandboxPage() {
  const entries = await getSandboxEntries();

  return (
    <div className="max-w-xl pt-8 md:pt-16">
      <header className="mb-10">
        <h1 className="font-medium">Sandbox</h1>
        <p className="mt-1 text-muted">Questions I&apos;ve asked, and what I found out.</p>
      </header>

      {entries.length === 0 ? (
        <p className="text-muted">
          Nothing here yet. Add an entry in the <Link href="/studio" className="underline">Studio</Link> under
          Sandbox.
        </p>
      ) : (
        <ol className="flex flex-col gap-12">
          {entries.map((entry) => (
            <li key={entry._id}>
              <article>
                <time dateTime={entry.date} className="text-muted">
                  {formatDate(entry.date)}
                </time>
                <h2 className="mt-1 font-medium">{entry.question}</h2>
                {entry.notes && <p className="mt-3 whitespace-pre-line">{entry.notes}</p>}
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
