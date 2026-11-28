import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },

  images: {
    // Showcase dashboard mockups are authored as vector SVG assets.
    // Allow them through the image optimizer with a strict CSP so the
    // SVGs cannot execute scripts when served from this origin.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy:
      "default-src 'self'; script-src 'none'; sandbox;",

    /*
     * Serve modern formats.
     *
     * The hero photograph is the largest
     * contentful paint on the site, so the
     * order matters: AVIF first (roughly
     * half the bytes of the WebP master at
     * the same visual quality), WebP for
     * everything older. Browsers negotiate
     * via the Accept header, so this costs
     * nothing for clients that cannot decode
     * AVIF.
     */
    formats: ["image/avif", "image/webp"],

    /*
     * Next.js 16 requires an explicit
     * quality allowlist and defaults to
     * `[75]`; a `quality` prop outside the
     * list is silently snapped to the
     * nearest allowed value, and a direct
     * optimizer request is rejected with 400.
     *
     * 70 is used for large decorative
     * photography, 75 for the hero and
     * 90 for the campus map, whose labels
     * need to stay legible.
     */
    qualities: [70, 75, 90],

    /*
     * Keep the generated variants small.
     *
     * The previous default emitted a
     * 3840px-wide variant for a hero that is
     * never displayed wider than the viewport,
     * and a 1440px variant even when the CSS
     * `sizes` attribute said 100vw on a phone.
     * Trimming the top of the ladder removes
     * the largest, most expensive transforms
     * from the optimizer's queue.
     */
    deviceSizes: [360, 420, 640, 750, 828, 1080, 1200, 1440, 1920, 2560],

    imageSizes: [64, 96, 128, 160, 256, 320, 384, 512],

    /*
     * Optimized variants are immutable; a
     * changed source produces a new URL.
     */
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  /*
   * Ship fewer bytes of framework runtime to
   * the browser on the marketing surface.
   *
   * `optimizePackageImports` rewrites
   * barrel imports into direct module
   * imports, so the icon set does not pull
   * its entire index into the client bundle
   * for the handful of glyphs each section
   * actually uses.
   */
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
