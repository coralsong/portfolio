import type { NextConfig } from "next";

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
