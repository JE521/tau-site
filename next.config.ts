import type { NextConfig } from "next";

/**
 * Static export configuration.
 * `next build` produces an `out/` directory of plain HTML/CSS/JS that nginx
 * can serve directly — no Node runtime needed in production.
 *
 * `images.unoptimized: true` disables the Image Optimization API, which
 * requires a running server. We'll just use plain <img> / next/image with
 * raw sources.
 *
 * `trailingSlash: true` means /about → /about/index.html, which plays
 * nicer with static file servers.
 */
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
