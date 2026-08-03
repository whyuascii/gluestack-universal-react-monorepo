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

## Open questions

- None blocking #0. For #1 (Enums SSOT), the set of _generic_ enums to extract (vs
  RescueShift-domain ones like training/scheduling) is decided during that sub-project's
  own spec.
