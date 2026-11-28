import type { Metadata } from "next";
import { getSettings } from "@/sanity/fetch";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const { about, email, links } = await getSettings();

  return (
    <div className="max-w-xl pt-8 md:pt-16">
      <p className="whitespace-pre-line">
        {about || "Write a short bio in the Studio under Site settings."}
      </p>
      {(email || links?.length) && (
        <ul className="mt-8">
          {email && (
            <li>
              <a href={`mailto:${email}`} className="hover:underline underline-offset-2">{email}</a>
            </li>
          )}
          {links?.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noreferrer" className="hover:underline underline-offset-2">
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
