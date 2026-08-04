---
name: web-performance
description: Use when auditing or fixing web performance and accessibility in a react-native-web + Next.js app (apps/web) — low Lighthouse scores, slow LCP/FCP or high TBT, large bundle size / total payload, unused JavaScript or CSS, missing resource hints or font tuning, or a11y fails like color-contrast and heading-order. Covers RNW perf levers behind auth and the principle that public/SEO surfaces should stay RNW-free.
---

# Web Performance & A11y (react-native-web + Next.js)

`apps/web` renders shared `packages/ui` screens through **react-native-web (RNW) +
Gluestack + NativeWind**. That stack loads on every route, so the biggest structural cost is
RNW + Gluestack + the root provider chain. The levers below recover what's recoverable inside
the RNW app; §0 is the load-bearing architectural principle for anything public.

## 0. Public/SEO surfaces should stay RNW-free (the real fix)

The single biggest lesson: **RNW is the wrong tool for a public marketing/SEO/landing
surface — the fix is to not ship RNW there, not to micro-tune it.** RNW is fine behind auth
(`apps/web`, `noindex`, login wall) where SEO doesn't matter and first paint is less critical.

If you add a public/anonymous surface (marketing, docs, landing), keep it RNW-free:

- **Give it its own Next.js app** (e.g. a static-export app), not a route group inside
  `apps/web`. Next.js **route-prefetching** eagerly prefetches linked in-app routes; if those
  routes are RNW (~1 MB), every public page downloads the RNW bundle in the background and TBT
  never drops — even with First Load JS trimmed. A separate app makes links to the auth app
  **cross-origin**, so there's nothing same-origin to prefetch.
- **Static export recipe:** `next.config` → `output: "export"` + `images.unoptimized: true`;
  set `tsconfig` `jsxImportSource: "react"` to override a shared NativeWind base (otherwise
  every `.tsx` routes through `react-native-css-interop` and drags RNW in); import only light
  packages (config, i18n, analytics) — never `packages/ui` / `packages/components`; have forms
  `fetch` the API directly; put CSP/security headers at the CDN (a static export can't emit
  HTTP headers); point auth CTAs cross-origin via an env-based app URL.

**Rule:** if a page needs SEO or a fast first paint for anonymous visitors, it does not belong
in the RNW app. Everything below is for the RNW app itself.

## 1. `optimizePackageImports` — biggest unused-JS lever

`apps/web/next.config.ts` → `experimental.optimizePackageImports`: list large barrel-exported
first-party and icon/date packages (e.g. `@app/ui`, `@app/components`, `lucide-react-native`,
`lucide-react`, `date-fns`). Next rewrites each barrel import into deep imports so only used
symbols ship. Safe, no runtime change; add any new large barrel dep here.

Same file: `reactStrictMode: true`, `compress: true`, `productionBrowserSourceMaps: false`
(keep client maps out of the payload), `images.formats: ["image/avif", "image/webp"]`.

## 2. Modern browserslist — drop ES5 down-leveling

`apps/web/package.json` → target evergreen browsers (e.g. `chrome/edge >= 109`,
`firefox >= 115`, `safari/ios_saf >= 16`, `not dead`). Without an explicit modern target,
SWC down-levels to ES5 and injects legacy polyfills (~20 KiB, "legacy JavaScript" audit).

## 3. Resource hints — warm handshakes off the critical path

`apps/web/src/app/layout.tsx` `<head>`:

- **`preconnect`** (full TCP+TLS) only origins hit on nearly every visit — e.g. the API
  origin derived defensively from `NEXT_PUBLIC_API_URL` (with a localhost fallback so a bad
  env var can't break render).
- **`dns-prefetch`** (cheap, no held socket) for conditional/third-party origins (analytics
  ingest/assets, ads) that load post-consent or on private pages only.

## 4. Fonts — don't preload below-the-fold faces

`next/font/google` self-hosts at build (no runtime font origin). Keep `display: "swap"` on
every face; keep `preload` only on faces that paint above the fold (body/heading). Set
`preload: false` on faces that never appear in the first viewport (e.g. a numeral/mono face)
to free LCP-critical priority budget.

## 5. Defer non-critical client widgets

Bottom-of-page, purely-client widgets (banners, consent, sync) via
`next/dynamic(..., { ssr: false })` in `apps/web/src/app/providers.tsx`. They stay out of the
server render and first-load JS and hydrate after interactive. Safe when consent defaults to
"denied" so nothing tracking-related runs before opt-in regardless of mount timing.

## 6. Third-party — verify, don't re-introduce render-blocking

Confirm current state before "deferring" work; keep it this way:

- **Analytics consent-gated** — init only after opt-in, so a first-time visitor loads zero of
  it on first paint.
- **Ads scoped to `(private)`** — mounted in the private layout, never on public pages.

Net: no synchronous render-blocking third-party script on first paint. Never hoist
analytics/ads unconditionally into the root layout or `providers`.

## 7. Structural ceiling

Every route boots the RNW + Gluestack + provider stack via `layout.tsx` → `providers.tsx`
(~1 MB route-shared JS). This is acceptable behind login (`noindex`); the fix for public pages
is §0, not un-splitting. Secondary notes:

- **Unused CSS** is mostly the shared cross-platform Tailwind `safelist` in
  `packages/tailwind-config` — **shared with native**, which can't purge dynamically-composed
  classes. Tighten only with proof a pattern is web-only, or you break mobile styling.
- **Images:** cross-platform `<img>` inside `packages/ui` renders through RNW, not the Next
  image pipeline, so it **can't** use `next/image`. Levers are the AVIF/WebP config (§1) plus
  upstream asset compression.

## 8. Accessibility

**Heading order:** a shared `Heading` that maps `size` → tag emits multiple `<h1>`s and
skipped levels. Pass an **explicit `as`** on every section/card heading for a clean
`h1 → h2 → h3` outline. Rule: exactly one `h1` per page; never let visual `size` pick the tag.

**Color contrast (WCAG AA 4.5:1):** step one shade darker for foreground text / button fills
behind white text (e.g. prefer `-700` over `-600` for status text; a `-600` fill under white
button text). Stay on semantic design tokens (`.claude/rules/ui.md`) — no hardcoded hex.

## Quick checklist

1. New large barrel/icon/date dep in web? → add to `optimizePackageImports`.
2. New third-party script? → consent-gated and/or scoped to `(private)`; never unconditional
   in root layout.
3. New below-the-fold client widget? → `next/dynamic({ ssr: false })`.
4. New font? → `preload` only above-the-fold faces; `display: "swap"` always.
5. New `<Heading>`? → explicit `as`; one `h1` per page.
6. New status/badge/button color? → verify AA (darker fg, darker fill behind white text).
7. New public/SEO/anonymous page? → keep it RNW-free (§0), not in the RNW app.
