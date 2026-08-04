# apps/marketing — Next.js 15 Static Marketing Site (generic template)

The public marketing site and SEO surface. A **Next.js 15 STATIC EXPORT**
(`output: "export"` + `trailingSlash: true`) that emits a plain `out/` directory of
HTML/JS/CSS, hostable from any static/CDN host (S3 + CloudFront, Cloudflare Pages,
Netlify, …). It is intended to own your public apex (`yourapp.com` / `www`). The
authenticated app is a SEPARATE app (`apps/web`, e.g. `app.yourapp.com`).

This app ships as a GENERIC template. Copy lives under a neutral placeholder brand
("Acme" / "Your App"); grep for `TODO:` to find every spot that needs your product's
real name, URL, copy, and assets before launch.

**ZERO react-native-web.** Every page is plain semantic HTML + Tailwind. That is what
lets a marketing page score 90+ on Lighthouse — pulling react-native-web onto a static
marketing page reintroduces the route-prefetch ceiling the split was built to avoid.

## The light-deps rule (do not break this)

- Depends ONLY on light packages: `@app/config`, `@app/i18n`, `@app/analytics`
  (+ `@app/tailwind-config`). **Never** import `@app/ui` or `@app/components` — they drag
  react-native-web into the bundle and break the static export.
- `transpilePackages` (in `next.config.ts`) lists only those light packages. No
  `react-native` → RNW webpack alias.
- **`tsconfig.json` overrides `jsxImportSource: "react"`** (the shared
  `@app/typescript-config/nextjs.json` base sets `"nativewind"`, which routes every `.tsx`
  through `react-native-css-interop` and pulls RNW in). This override is load-bearing —
  without it the export breaks on `react-native/index.js` flow syntax. See the
  `rnw-nativewind-gotchas` skill.

## Config (`next.config.ts`)

```ts
output: "export",              // static HTML → out/
trailingSlash: true,           // every route becomes /path/index.html
images: { unoptimized: true }, // no server → next/image optimization unavailable
transpilePackages: ["@app/config", "@app/i18n", "@app/analytics"],
```

Do NOT add a `headers()` function — a static export cannot emit HTTP response headers, so
it is silently ignored. CSP + security headers must live at the **CDN edge** (CloudFront
response-headers policy, Cloudflare Transform Rule, a `_headers` file, etc.).

## Cross-origin auth CTAs — `appHref()`

Auth routes (`/login`, `/signup`, `/reset-password`, `/verify-email`, `/invite`,
`/admin-invite`) live on the app origin, not here. `src/lib/links.ts` → `appHref(path)`
rewrites those prefixes to absolute `NEXT_PUBLIC_APP_URL` URLs; every other path stays
same-origin. Use it for all login/signup buttons.

## SEO

- `sitemap.ts` and `robots.ts` both set `export const dynamic = "force-static"` (required —
  a static export can't run them at request time).
- `images.unoptimized` means no `next/image` pipeline, so ship pre-optimized `.webp`/`.png`
  assets in `public/`.

## What is stubbed / placeholder in this template

- **Legal pages** (`/privacy`, `/terms`, `/cookies`) render GENERIC placeholder text from
  `src/components/marketing/pages/legal-sections.ts`. TODO: replace with your real,
  lawyer-reviewed policy before launch.
- **i18n** is wired minimally: `src/lib/marketing-i18n.ts` is a server-safe `t(key,
fallback)` shim that currently returns the English fallback. The `I18nextProvider` is
  mounted (client) for the cookie banner. TODO: back these with real `@app/i18n` namespaces.
- **Analytics/consent**: PostHog only initializes AFTER the visitor grants analytics
  consent (`src/lib/consent.ts` → `applyConsentToServices`). TODO: set
  `NEXT_PUBLIC_POSTHOG_KEY` and confirm your consent categories.
- **Contact form** (`/contact`) is a `mailto:` placeholder — no captcha, no API wiring.
  TODO: point it at your real contact endpoint (add a captcha before going live).

## Build

```bash
pnpm --filter @app/marketing build     # → apps/marketing/out/
```
