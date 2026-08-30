import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    Pin the project root.

    Without this, Next.js walks up the folder tree looking for a lock file and
    finds one in C:\Users\Zbook, outside this project. Setting the root
    explicitly stops it guessing.
  */
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },

  images: {
    /*
      Product photos are local files in /public/products for now.

      When real photos move to an image host (Cloudinary, Cloudflare R2, S3),
      add the hostname to remotePatterns here. Next.js blocks remote images by
      default so that nobody can point our image optimiser at arbitrary URLs.
    */
    remotePatterns: [],

    /*
      Next.js 16 caches optimised images for 4 hours by default. That is right
      in production, but in development it means replacing a photo appears to
      do nothing — the old one keeps being served and you assume the code is
      broken. Ten seconds while developing, the sensible default when live.
    */
    minimumCacheTTL: process.env.NODE_ENV === "development" ? 10 : 14400,
  },
};

export default nextConfig;
