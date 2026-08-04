import type { NextConfig } from "next";

// -----------------------------------------------------------------------------
// Public marketing site — STATIC EXPORT (generic template)
// -----------------------------------------------------------------------------
// This app is a GENERIC marketing-site shell. It is a Next.js STATIC EXPORT
// (`output: "export"`) that emits a plain `out/` directory of HTML / JS / CSS,
// intended to be hosted from any static/CDN host (S3 + CloudFront, Cloudflare
// Pages, Netlify, etc.). It contains ZERO react-native-web — every page is plain
// semantic HTML + Tailwind. It depends ONLY on LIGHT workspace packages
// (@app/config, @app/i18n, @app/analytics) and NEVER imports @app/ui or
// @app/components (they drag react-native-web in and break the export).
//
// SECURITY HEADERS / CSP:
// `output: "export"` produces static files and therefore CANNOT emit HTTP
// response headers — Next's `headers()` function is a no-op for a static export.
// The CSP + security headers that the authenticated app (apps/web) sets via its
// `headers()` function must instead be applied at the CDN edge (e.g. a CloudFront
// response-headers policy, a Cloudflare Transform Rule, or a `_headers` file).
// Do NOT add a `headers()` function here; it would be silently ignored and give a
// false sense of coverage.
const nextConfig: NextConfig = {
  // Static HTML export → `out/`.
  output: "export",
  // next/image optimization needs a running server; it is unavailable in a static
  // export, so images must be served unoptimized (ship pre-optimized assets).
  images: { unoptimized: true },
  // Cleaner static-host routing: every route becomes `/path/index.html`.
  trailingSlash: true,
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  reactStrictMode: true,
  compress: true,
  productionBrowserSourceMaps: false,
  // ONLY the light workspace packages are transpiled. No react-native → RNW alias.
  // TODO: never add @app/ui or @app/components here — that would pull in
  // react-native-web and break the static export.
  transpilePackages: ["@app/config", "@app/i18n", "@app/analytics"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
