import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/sanity/fetch";

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSettings();
  if (!name) return {};
  return { title: { default: name, template: `%s — ${name}` } };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { name } = await getSettings();

  return (
    <div className="flex min-h-dvh flex-col px-4 text-sm leading-snug md:px-6">
      <header className="flex items-baseline justify-between py-4 md:py-6">
        <Link href="/" className="font-medium">
          {name || "Coral Song"}
        </Link>
        <nav className="flex gap-4">
          <Link href="/work" className="hover:underline underline-offset-2">Work</Link>
          <Link href="/about" className="hover:underline underline-offset-2">About</Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="py-6 text-muted">© {name || "Coral Song"}</footer>
    </div>
  );
}
