# Architecture

A high-level tour of how this cross-platform monorepo fits together. The goal is
**80–90% code sharing** between web and mobile: business logic and screens live
once in shared packages, and each app is a thin platform wrapper around them.

For where to put code when building a feature, see
[BUILDING-FEATURES.md](./BUILDING-FEATURES.md). For local setup, see
[getting-started.md](./getting-started.md).

## Monorepo Layout

Managed with [Turborepo](https://turbo.build) + pnpm workspaces. Two top-level
groups: `apps/` (deployable targets) and `packages/` (shared code).

```
apps/
├── web/          # Next.js 15 web app (thin wrappers around shared screens)
├── mobile/       # Expo / React Native app (thin wrappers around shared screens)
├── api/          # Fastify 5 + oRPC API server, Zod validation, Postgres
└── admin/        # Internal admin portal (Next.js)

packages/
├── ui/           # Shared screens, hooks, Zustand stores, oRPC API client
├── components/   # Cross-platform UI primitives (Gluestack UI + NativeWind)
├── core-contract/# oRPC API contracts — the type-safe boundary between UI and API
├── database/     # Drizzle ORM schemas + PostgreSQL connection
├── auth/         # Better Auth config + web/native clients
├── config/       # RBAC, rate limits, time constants, query params
├── i18n/         # i18next translations (English + Spanish)
├── analytics/    # PostHog events + feature flags, OpenTelemetry
├── mailer/       # Transactional email (Resend + React Email)
├── notifications/# Self-hosted inbox (Postgres + SSE) + better-notify (email/web push) + Expo Push
├── subscriptions/# Unified entitlements (Polar web + RevenueCat mobile)
├── ads/          # Google AdMob (mobile) + AdSense (web)
├── utils/        # Isomorphic helpers (TypeScript, Zod, URL building)
├── tailwind-config/  # Shared Tailwind/NativeWind theme config
├── typescript-config/# Shared tsconfig bases
└── eslint-config/    # Shared ESLint config
```

## Layer Rules

Packages are organized into layers. **Lower layers cannot import from higher
layers** — this keeps dependencies flowing in one direction and prevents cycles.

```
L1 (Foundation):  typescript-config, eslint-config, tailwind-config, config
L2 (Infra):       database, auth, mailer
L3 (Features):    components, i18n, analytics, notifications, subscriptions
L4 (Business):    ui (screens, hooks, stores)
L5 (Apps):        web, mobile, api, admin
```

For example: `packages/ui` (L4) may import from `packages/components` (L3) and
`packages/config` (L1), but `packages/database` (L2) must never import from
`packages/ui` (L4).

## Cross-Platform Pattern: Shared Screens, Thin App Wrappers

The core idea that enables high code sharing:

- **All screens, hooks, and stores live in `packages/ui/src/`.** They are written
  once using cross-platform primitives from `packages/components` (which render on
  both React DOM and React Native via NativeWind).
- **Apps contain only thin wrappers.** `apps/web` (Next.js App Router) and
  `apps/mobile` (Expo Router) import a shared screen and mount it at a route. They
  handle platform-specific concerns — navigation, metadata, native modules — and
  little else.
- **Platform-specific files** use extension suffixes when a component genuinely
  needs to differ: `.web.tsx`, `.native.tsx`, `.ios.tsx`, `.android.tsx`.

```
packages/ui/src/screens/LoginScreen.tsx   ← written once, shared

apps/web/src/app/login/page.tsx           ← thin wrapper (web route)
apps/mobile/app/login.tsx                 ← thin wrapper (Expo route)
```

A practical consequence: mobile passes its own native `signOut` into shared
screens rather than the screen importing a platform-specific auth client.

## Contract-First API Flow

The API boundary is defined once as a **contract** and shared by both sides, so
the client and server can never drift out of type sync.

```
packages/core-contract/   ← oRPC contracts (request/response Zod schemas)
        │
        ├──────────────► apps/api/src/routes + services   (server implements it)
        │
        └──────────────► packages/ui/src/api (oRPC client) (UI calls it, fully typed)
```

1. **Define the contract** in `packages/core-contract` — input/output shapes as
   Zod schemas.
2. **Implement it** in `apps/api` — route handlers and services that satisfy the
   contract, backed by `packages/database` queries.
3. **Consume it** from `packages/ui` — a type-safe oRPC client used inside query
   and mutation hooks. Changing a contract surfaces type errors on both ends.

Typical feature order: **database schema → contract → service → route → hooks →
screen → i18n → app routes.**

## API Middleware Chain

Requests to the API pass through a composable middleware stack (see
`apps/api/src/middleware/`). Middleware run in order, each adding context or
enforcing access before the route handler executes:

```
authMiddleware          → verifies the session, attaches the user
tenantMiddleware        → resolves + isolates the active tenant (org/group)
createRBACMiddleware()  → checks two-tier role permissions (resource, action)
requireFeature() /      → gates by subscription entitlement / feature flag
  requireTier()
```

Supporting middleware:

- **`activityMiddleware`** — records user activity.
- **`optionalAuthMiddleware`** — for endpoints that work with or without a session.
- **Admin chain** — the admin portal uses `adminAuthMiddleware` plus admin-role
  guards (`requireReadOnly`, `requireSupportRW`, `requireSuperAdmin`).
- **Rate limiting** — configured via `packages/config` and applied at the server
  level.

Not every route uses every layer — public endpoints skip auth/tenant, and only
gated features reach for `requireFeature`/`requireTier`.

## Where to Go Next

- **[getting-started.md](./getting-started.md)** — Run the stack locally
- **[BUILDING-FEATURES.md](./BUILDING-FEATURES.md)** — Where your code goes
- **[guides/](./guides/)** — Deep dives (API, Auth, Database, RBAC, Notifications, etc.)
- **[CLAUDE.md](../CLAUDE.md)** — Architecture summary for AI-assisted development
