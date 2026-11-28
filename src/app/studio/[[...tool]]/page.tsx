import { NextStudio } from "next-sanity/studio";
import config from "../../../../sanity.config";
import { isSanityConfigured } from "@/sanity/env";

export { metadata, viewport } from "next-sanity/studio";

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <p className="p-6 text-sm">
        Sanity isn&apos;t connected yet. Add NEXT_PUBLIC_SANITY_PROJECT_ID to .env.local (see README).
      </p>
    );
  }
  return <NextStudio config={config} />;
}
