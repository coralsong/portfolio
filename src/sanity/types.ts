export type SanityImage = {
  alt?: string;
  hotspot?: { x: number; y: number; width: number; height: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  asset?: {
    _id: string;
    url: string;
    metadata?: { lqip?: string; dimensions?: { width: number; height: number } };
  };
};

export type ArtworkSummary = {
  _id: string;
  title: string;
  slug: string;
  year?: number;
  image?: SanityImage;
};

export type Artwork = ArtworkSummary & {
  medium?: string;
  dimensions?: string;
  description?: string;
};

export type Settings = {
  name?: string;
  about?: string;
  email?: string;
  links?: { label: string; url: string }[];
};
