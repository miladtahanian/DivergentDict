import type { NextConfig } from "next";

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Static export so the app can be hosted on GitHub Pages.
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  // Keep test/E2E builds out of `.next` so `next build` never clobbers a
  // running dev server's compiler cache.
  distDir: process.env.NEXT_DIST_DIR?.trim() || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
