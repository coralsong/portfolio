import type { NextConfig } from "next";

const PHOTOBOOTH = "https://great-great-grand-twin-photobooth.vercel.app";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The Matter Out of Place book site is plain HTML in public/matter-out-of-place/.
  // Its pages set <base href="/matter-out-of-place/">, so they work at these clean URLs.
  rewrites() {
    return [
      { source: "/matter-out-of-place", destination: "/matter-out-of-place/index.html" },
      { source: "/matter-out-of-place-games", destination: "/matter-out-of-place/games.html" },
      // The Great-Great-Grand Twin Photobooth is its own Vercel project (~/core3.3).
      // It sets <base href="/photobooth/">, so it works here and on its vercel.app URL.
      { source: "/photobooth", destination: `${PHOTOBOOTH}/photobooth/` },
      { source: "/photobooth/:path*", destination: `${PHOTOBOOTH}/photobooth/:path*` },
    ];
  },
  redirects() {
    return [
      // the fridge used to live at /fridge; it is the home page now
      { source: "/fridge", destination: "/", permanent: true },
      { source: "/matter", destination: "/matter-out-of-place", permanent: false },
      { source: "/matter/games.html", destination: "/matter-out-of-place-games", permanent: false },
      { source: "/matter/:path*", destination: "/matter-out-of-place/:path*", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
