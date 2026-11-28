import { Image } from "next-sanity/image";
import type { SanityImage } from "@/sanity/types";

export function ArtworkImage({
  image,
  alt,
  sizes,
  preload,
  className,
}: {
  image?: SanityImage;
  alt: string;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  if (!image?.asset?.url) return null;
  return (
    <Image
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      src={image as any}
      alt={image.alt || alt}
      sizes={sizes}
      preload={preload}
      placeholder={image.asset.metadata?.lqip ? "blur" : "empty"}
      className={className}
    />
  );
}
