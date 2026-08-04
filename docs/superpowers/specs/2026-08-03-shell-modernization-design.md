# Shell Modernization — Design

**Date:** 2026-08-03
**Status:** Approved (program decomposition + sub-project #0)
**Author:** brainstormed with the maintainer

## Goal

Bring the base monorepo (`gluestack-universal-react-monorepo`) up to the proven
patterns that emerged while building **RescueShift** from it, so the base stays a
**clean, generic shell** — a place where developers and future agents start new
projects on battle-tested structure.

**North star:** everything lands **generic**. No RescueShift branding, domains, stack
choices, or example features leak into the shell. The base keeps its own neutral example
surfaces (dashboard, settings, tenants, todos, invites, notifications, auth, admin).

## Context: what already matches RescueShift (no work needed)

Investigation showed the base has **already adopted** much of RescueShift's architecture:

| Pattern                  | Base status                                                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data-layer conventions   | ✅ `hooks/queries/keys.ts` (query-key factory), `constants/cache.ts`, `stores/` (zustand) all present                                                                 |
| UI primitives colocation | ✅ `packages/components` (primitives) + `packages/ui/src/components` (composites) — same split RescueShift uses; RescueShift did **not** delete `packages/components` |
| Database queries layer   | ✅ `packages/database/src/queries/` present (auth, features, notifications, tenant)                                                                                   |
| Notifications engine     | ✅ package structure + deps already match RescueShift's better-notify + Expo Push design; Novu removal is essentially complete in code                                |

## Out of scope (RescueShift-specific — do not backport)

- Skills: `rescueshift-deploy`, `rescueshift-design-system` ("Firehouse Editorial"),
  `rescueshift-security`, `stripe-revenuecat-billing`, `video-marketing`, `visual-content`,
  `copywriting`, `nextjs-rnw-web-performance` (RescueShift-tuned).
- `development/` infra runbooks (CloudFront cutover, Pulumi modules), Supabase, Stripe,
  AWS deploy specifics.
- Marketing pages tied to RescueShift persona/content (e.g. `/kelly`).

## Program decomposition

Too large for one spec. Five sub-projects, each with its own spec → plan → implement
cycle. Recommended sequence:

| #   | Sub-project                                                                                                 | Rationale                                             | Size |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---- |
| 0   | **Checkpoint the in-progress shell-improvement batch**                                                      | Clean, committed tree before structural surgery       | S    |
| 1   | **Enums SSOT** — `packages/config/src/enums/` + barrel                                                      | Foundational (L1); contracts/schema/UI import from it | M    |
| 2   | **API restructure** — `orpc-routes`→`routes/{private,public,admin}/<domain>`, `actions`→`services/<domain>` | Core scaling win; depends on enums                    | L    |
| 3   | **Marketing app** — generic `apps/marketing` static-export shell + light-deps rule                          | Independent, additive                                 | M    |
| 4   | **Docs/skills alignment** — CLAUDE.md, rules/api.md, building-features, backend-developer, README           | Reflects final shell for future agents                | M    |

This design doc covers the **program** (context above) and the **detailed design for
sub-project #0**. Sub-projects #1–#4 will each be brainstormed/spec'd when reached.

---

## Sub-project #0 — Checkpoint the shell-improvement batch (DETAILED DESIGN)

### Problem

The working tree carries a large uncommitted batch (77 modified, 10 deleted, ~22 new)
spanning several unrelated themes. It must reach a clean, committed checkpoint on a
branch before the restructure begins, so later work has a stable base and reviewable
history.

### Approach

Split the batch into **themed logical commits** on a dedicated branch, gated by a
verification pass. No squash into one opaque commit; no misleading single-theme message.

### Branch

Create `chore/shell-modernization` off `main`. All checkpoint commits land here.

### Verification gate (run BEFORE committing)

- `pnpm typecheck` — must pass.
- `pnpm lint` — must pass (or record pre-existing failures explicitly; do not silently
  pass over them).
- If either fails on the in-progress work, fix within the relevant theme before
  committing that theme, or report and pause.

### Commit groups (themes)

Files are assigned to the first matching theme. Each is a conventional-commit.

1. **`feat(notifications): complete Novu → better-notify migration`**
   `packages/notifications/**`, `apps/api/src/actions/notifications.ts`,
   `apps/api/src/lib/notification-handlers.ts`, `apps/api/src/plugins/novu-bridge.ts` (del),
   `apps/web/src/components/NovuInbox.tsx` (del), `apps/web/src/app/providers.tsx`,
   `packages/core-contract/src/contracts/private/notifications.ts`,
   `packages/database/src/dto/notifications/**`,
   `packages/database/src/schema/tables/notifications/**`,
   `packages/database/drizzle/**` (new 0002 migration + meta), notification i18n keys,
   `docs/guides/NOTIFICATIONS.md`.

2. **`ci: consolidate deploy workflows and add security scanning`**
   `.github/workflows/deploy-api.yml` (del), `deploy-web.yml` (del), `deploy.yml` (new),
   `security.yml` (new), `.github/workflows/README.md`, `.gitleaks.toml`,
   `docker-compose.prod.yml`, `apps/api/src/lib/turnstile.ts`,
   `apps/api/src/middleware/rate-limit.ts`, rate-limit plugin/cors/auth plugin edits.

3. **`docs: add architecture, skills-customization, and UX-psychology guides`**
   `docs/ARCHITECTURE.md`, `docs/CUSTOMIZING-SKILLS.md`, `docs/UX-PSYCHOLOGY.md`,
   `docs/DEPLOYING.md`, `docs/getting-started.md`, `docs/WORKING-WITH-CLAUDE.md`,
   `docs/guides/MOBILE.md`, `README.md`, `CLAUDE.md`, `apps/api/CLAUDE.md`,
   `packages/*/CLAUDE.md`, `packages/*/README.md`, `deployment/pulumi/README.md`,
   `.cursor/rules/**`.

4. **`chore(skills): update skill set and rules`**
   `.claude/skills/**` (modified + new: appstore-review-compliance, rnw-nativewind-gotchas,
   security-patterns, web-performance), `.claude/rules/ui.md`.

5. **`chore(tooling): add setup, rename-project, and deploy scripts`**
   `scripts/setup.sh`, `scripts/rename-project.sh`, `scripts/deploy.sh`, `.env.example`,
   `.gitignore`, `package.json`, `docker-compose.yml`, plus any residual UI/subscriptions
   edits (`packages/ui/src/components/AppNavBar.tsx`,
   `packages/subscriptions/src/providers/revenuecat.ts`) grouped under the closest theme.

> Exact file→theme assignment is finalized during implementation by reading each diff;
> the groups above are the intended shape. A file that clearly belongs to a different
> theme moves there.

### Constraints / guardrails

- **Do not push** unless explicitly asked. Commits stay local on the branch.
- Follow the repo commit convention (lowercase conventional commit; the maintainer's
  `Co-Authored-By` trailer per CLAUDE.md workflow).
- The generated migration `0002_*.sql` is committed as-is with its notifications theme;
  do not regenerate.

### Success criteria

- `git status` clean after the checkpoint.
- History on `chore/shell-modernization` shows ~5 readable, themed commits.
- `pnpm typecheck` passes on the committed tree.

### Testing

This sub-project ships no runtime behavior change beyond what's already in the tree; its
"test" is the verification gate (typecheck/lint green) plus a clean `git status`. The
notifications migration's own correctness is assumed from the in-progress work and is not
re-litigated here — if typecheck surfaces a break, it is fixed in theme #1.

---

## As-built status

- **#0 — DONE** (branch `chore/shell-modernization`): 5 themed checkpoint commits
  (notifications / ci-security / docs / skills / tooling). `pnpm typecheck` green, tree clean.
- **#1 — DONE**: `packages/config/src/enums/` established (subscriptions, admin, users,
  system, workspace) + barrel. **Notable:** broke a pre-existing `config → core-contract`
  circular dependency by relocating the subscription entitlement types into `config`;
  `core-contract` now depends on `config` and re-exports those types. 31 inline `z.enum`
  sites migrated. Full monorepo `pnpm typecheck` green (17/17).
  - Deliberately left inline (variants, not centralized): admin subscription-status with
    `"none"`, `["active","suspended"]` subset, `["7d","30d","90d"]`, search-type,
    provider-with-`none`, `["ios","android","web"]`, locale/tenant-role arrays. Tenant roles
    (`owner/admin/member`) already live in `rbac/`; a future pass could point contracts there.
- **#2 — DONE** ([spec](./2026-08-03-api-restructure-design.md)): `actions/ → services/`
  (`XActions → XService`); `orpc-routes/` folded under `routes/` (`fastify-handlers.ts` for
  the Fastify layer, `index.ts` for the oRPC router); monolithic private (472) + admin (392)
  route files split into per-domain `<domain>.routes.ts` + slim assembly `index.ts`; shared
  admin auth chains extracted to `routes/admin/_auth.ts`. `pnpm --filter api build` + full
  `pnpm typecheck` green. Behavior/route-shapes unchanged.
- **#4 — DONE** (done ahead of #3): aligned 13 doc/skill/rule files (CLAUDE.md,
  `.claude/rules/api.md`, `backend-developer`, `building-features`, `new-endpoint`,
  `apps/api/CLAUDE.md`, API/RBAC/notifications guides) with `services/`,
  `routes/<scope>/<domain>.routes.ts`, and enums SSOT. Grep-clean of stale `actions/` /
  `orpc-routes/` path references.
- **#3 — DONE**: `apps/marketing` — a generic Next.js 15 static-export shell
  (`output: export`, zero react-native-web, light-deps only, `jsxImportSource: react`
  override) with TODO-marked generic pages (landing/features/pricing/about/contact/faq/
  download + privacy/terms/cookies), nav/footer/hero/cta/faq/legal components, cookie-consent
  - PostHog-on-consent, and a `CLAUDE.md` documenting the light-deps rule. `pnpm install` +
    `pnpm --filter @app/marketing typecheck` + `build` (emits `out/`, 15 routes) all green.
    Full monorepo typecheck 18/18.

## Program complete

All five sub-projects done on `chore/shell-modernization` (16 code/doc commits + spec
commits), working tree clean, full `pnpm typecheck` green (18/18) throughout. The base is
now a cleaner generic shell: no `config→core-contract` cycle, enums SSOT, per-domain
`services/` + `routes/`, docs that match the code, and a static-export marketing app.
Nothing pushed — the branch awaits review/PR.

## #2 pre-scan notes (for when it starts)

The base API already has `apps/api/src/actions/*.ts` as mostly **one file per domain**
(dashboard, notifications, settings, tenants, todos, invites, me, waitlist, admin-\*), so
`actions → services` is closer to a rename + `.service.ts` suffix than a re-split. The base
also already has BOTH `apps/api/src/routes/` and `apps/api/src/orpc-routes/`; RescueShift
consolidated onto `routes/`. The real work is splitting the monolithic
`orpc-routes/{private,public,admin}/index.ts` into `routes/<scope>/<domain>.routes.ts` and
rewiring `app.ts`/imports. Largest, highest-churn sub-project — warrants its own spec.

## Open questions

- None blocking. #2's exact domain boundaries + whether to fold the existing `routes/` and
  `orpc-routes/` together are decided in #2's own spec.
