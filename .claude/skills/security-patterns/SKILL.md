---
name: security-patterns
description: Use when touching auth, rate limiting / abuse protection, IDOR or tenant data isolation, account deletion / user erasure, or any brute-force-sensitive endpoint. Explains the defense-in-depth architecture, where each layer lives in this template, and which layers are patterns still to add.
---

# Security Patterns

The reference for how this template defends auth, abuse, tenant data, and user
erasure. Every claim is anchored to a file — follow the ref before changing it.
Some layers already exist in the template; others are marked **PATTERN TO ADD**
(the architecture is described, but no code exists yet — implement it per-project).

## Rate limiting — layered, defense-in-depth

There is no single rate limiter. Independent layers stack so a bypass of one is
still caught by another. Layers 1–2 are IP/route-coarse; 3 is per-account; 4 is
per-procedure.

| Layer                        | Scope                           | Where                                       | Status                        |
| ---------------------------- | ------------------------------- | ------------------------------------------- | ----------------------------- |
| 1 — Global Fastify limit     | All HTTP routes, per IP         | `apps/api/src/plugins/rate-limit.ts`        | **EXISTS**                    |
| 2 — Better Auth limiter      | Auth endpoints, stricter        | `packages/auth/src/config.ts` (`rateLimit`) | **EXISTS**                    |
| 3 — Per-account lockout      | Single-account brute force      | —                                           | **PATTERN TO ADD**            |
| 4 — Per-procedure oRPC limit | Sensitive procedures, IP+userId | `apps/api/src/middleware/rate-limit.ts`     | **EXISTS (no presets wired)** |

### Layer 1 — Global Fastify limit (EXISTS)

`apps/api/src/plugins/rate-limit.ts` registers `@fastify/rate-limit` with
`global: true` — a baseline limit on **every** route (including `/api/auth/*`).

- Tunable via env: `RATE_LIMIT_MAX` (default `100`), `RATE_LIMIT_WINDOW_MS` (default `60000`).
- Keys by `request.ip`, which Fastify derives correctly from `X-Forwarded-For`
  **only** when `trustProxy` is enabled (set it behind a load balancer / CDN).
  **Never** parse `X-Forwarded-For` manually — it is trivially spoofable.
- Individual routes can tighten/relax via their own `config.rateLimit`.

### Layer 2 — Better Auth built-in limiter (EXISTS)

`packages/auth/src/config.ts` → `rateLimit` block. Global limit plus stricter
`customRules` for auth endpoints:

- `/sign-in/*` and `/sign-up/*` → `AUTH_MAX_REQUESTS`
- `/forget-password` → `5` per window

Extend `customRules` when you add reset/verify/enumeration-sensitive endpoints
(e.g. `/reset-password`, `/send-verification-email` → 3–5/window to throttle
inbox-spam relay and the "account already exists" enumeration oracle).

### Layer 3 — Per-account login lockout (PATTERN TO ADD)

The IP limit can't stop a distributed/slow brute force against ONE email. Add a
lockout counter keyed per email, wired via Better Auth `hooks.before` /
`hooks.after` on `/sign-in/email`:

- Threshold (e.g. 5 failed sign-ins) → lock for a base window (e.g. 15 min),
  exponential backoff per extra failure, capped (e.g. 1 h). Counter TTL forgets
  after idle.
- `before` rejects a locked account; `after` clears on success / records on failure.
- **Every path MUST fail open** — swallow any storage error and allow the
  sign-in, so a store hiccup can never lock real users out.
- Reuse the **generic** invalid-credentials message so lockout state is never an
  account-enumeration oracle.
- Back it with the shared store (Layer 4's Redis path) so it works multi-instance.

### Layer 4 — Per-procedure oRPC limits (EXISTS; presets TO ADD)

`apps/api/src/middleware/rate-limit.ts` exports two factories (also re-exported
from `apps/api/src/middleware/index.ts`):

- `createRateLimitMiddleware(max, windowMs, keyPrefix)` — **authenticated**, keyed
  by **BOTH userId AND ip** (both counters must pass, so an attacker with many
  accounts can't rotate past it). Place **AFTER** `authMiddleware`.
- `createPublicRateLimitMiddleware(max, windowMs, keyPrefix)` — **unauthenticated**,
  keyed by IP only.

**PATTERN TO ADD:** define named presets and attach them, e.g.
`const joinRateLimit = createRateLimitMiddleware(5, 60_000, "join")`, then
`.use(authMiddleware).use(joinRateLimit)` on the procedure. Candidates: join/invite
codes, account-deletion request/confirm, contact form, public GET endpoints.

**Wiring note:** IP keying only works once the oRPC context carries the client IP.
Add `clientIp: req.ip` to the oRPC context in `apps/api/src/app.ts` (the middleware
reads `ctx.clientIp ?? ctx.request?.ip`, else falls back to `"unknown"`).

### Multi-instance production requirement

Layer 4 uses an in-memory `Map` by default — behind N instances an attacker gets
**N× each limit**. Set `REDIS_URL` to enforce one shared atomic counter across
instances (`ioredis` is imported lazily via a string specifier, so it is a
deploy-time dep, not required for local dev). The middleware `console.warn`s at
boot when `NODE_ENV === "production" && !REDIS_URL`. **In multi-instance prod,
`REDIS_URL` is mandatory** — and Layer 3, when added, must share the same store.

## IDOR-safe endpoint pattern (EXISTS)

The acting user is ALWAYS derived from the **session**, never from a
client-supplied id/param/body field.

- Auth is enforced by `authMiddleware` (`apps/api/src/middleware/auth.ts`): it calls
  `betterAuth.api.getSession()` and throws **`UNAUTHORIZED`** if there is no/expired
  session, attaching `context.user` / `context.session` for handlers.
- Tenant isolation: `tenantMiddleware` (`apps/api/src/middleware/tenant.ts`)
  validates the user is a member of their **active** tenant and attaches
  `context.membership` / `context.tenant`. For a tenant id that comes from **input**
  (not the active tenant), call `validateTenantAccess(tenantId, context)` from the
  same file — it re-checks membership before returning tenant data.
- RBAC + feature gating stack on top:
  `authMiddleware → tenantMiddleware → createRBACMiddleware(resource, action) → requireFeature(feature)`
  (all in `apps/api/src/middleware/`).

**Rule when adding an endpoint:** never accept a `userId`/`tenantId` from the client
to identify the caller — take identity from `context.user.id` and the active tenant
from `context.tenant.id`. A client-supplied id is only ever a **target** that must
be authorization-checked (via `tenantMiddleware`, `validateTenantAccess`, or an
explicit ownership `WHERE` clause) against the session user's tenant/role. Scope
every query by the context-derived owner/tenant id.

## Account deletion — GDPR-style erasure (PATTERN TO ADD)

No deletion service exists in the template yet. When you add one, make it a single
source of truth (e.g. `performAccountDeletion(userId, { source, reason })` in
`apps/api/src/services/`) and follow these rules:

- **HARD delete, idempotent.** Erasure (GDPR / Apple ADV-ACCT / Google GOOG-DEL),
  not deactivation. If the user is already gone, return success — no throw.
- **Entry paths must be IDOR-safe** — never trust a client-supplied user id:
  - **In-app (authenticated):** behind `authMiddleware`, use `context.user.id` only.
    Require **re-auth** for password users (verify current password) before erasing.
  - **Public (unauthenticated):** email + **OTP only** — send a 6-digit code, store
    it **hashed** (SHA-256) with a short TTL, rate-limit it (Layer 4 public preset),
    and keep responses **neutral / no-enumeration** (always resolve success even if
    no account exists). Delete only the OTP-verified email's account.
- **Sole-owner guard:** if the user is the sole owner/admin of a tenant that still
  has OTHER members → throw `CONFLICT` so they transfer ownership first. A truly-solo
  tenant is torn down with the account.
- **Cascade / cleanup checklist:**
  - Cancel the user's personal subscription (Polar/RevenueCat); do NOT auto-cancel
    tenant subscriptions — they belong to the tenant.
  - Purge/anonymize per-tenant member data the user contributed.
  - Delete analytics identity (PostHog person + events), env-gated.
  - Revoke OAuth grants for linked social accounts, env-gated.
  - Delete any **non-cascading** FK rows first, then hard-delete the `user` row so
    the DB cascades sessions, accounts, memberships, notifications, etc.
  - Resync tenant seat/billing counts if a roster shrank.
- **Every external side effect is best-effort** — a third-party outage must never
  block the erasure.
- **Audit record:** write a compliance row storing a **hash** of the email (never
  plaintext), then send the confirmation email.
- **When adding any new user-data table**, confirm it cascade-deletes from `user`
  (Drizzle FK `onDelete: "cascade"`) or add it to the deletion service's manual
  cleanup, so erasure stays complete.

## Database row-level security — optional defense-in-depth

This template's only DB consumer is the API via Drizzle over `DATABASE_URL`
(`packages/database`), connecting as the owning role. The API is the gatekeeper
(auth + tenant + RBAC), so DB-level policies are **not** the authorization boundary.

If your Postgres provider auto-exposes a direct data API (e.g. Supabase PostgREST
via an `anon` key), that is a residual risk if the key leaks. Optional hardening:
enable **row-level security with zero policies (deny-by-default)** on every `public`
table — the owner role the API uses bypasses RLS, so the API is unaffected while
direct/anon roles are denied. Also disable the provider's data API if unused. Skip
this entirely if you use a plain Postgres instance with no public data API.

## Auth hardening (EXISTS — in `packages/auth/src/config.ts`)

- Secure cookies in production: `httpOnly`, `secure`, `sameSite: "strict"`.
- Session JWT uses the encrypted **JWE** strategy in production.
- Session expiry / rotation / fresh-age configured (see `packages/auth/CLAUDE.md`).
- Web inactivity auto-logout (`useInactivityLogout`).
- When adding social login, revoke tokens on erasure (see deletion checklist).

## Quick checklist when adding/changing security-sensitive code

- New sensitive endpoint? Add a Layer-4 preset in `middleware/rate-limit.ts` and
  place it **AFTER** `authMiddleware` (or the public factory before it).
- Identify the caller by `context.user.id` and tenant by `context.tenant.id` — never
  a client id. Client ids are targets to authorize, not identities to trust.
- Any new lockout/limit logic must **fail open** on storage errors.
- New user-data table? Ensure it cascade-deletes from `user` (or add it to the
  deletion cleanup) so erasure stays complete.
- Reset/verify/enumeration-adjacent auth endpoints need a strict Layer-2
  `customRules` entry.
- Multi-instance prod: set `REDIS_URL` so per-account and per-procedure limits are
  shared, not per-process.
