# Multi-Agent Development Skills

Specialized agent skills for collaborative feature development in this cross-platform monorepo.

**Quick start:** Say **"Build me [feature description]"** and the orchestrator coordinates all agents.

## Available Skills

| Skill               | Description                  | Use When                             |
| ------------------- | ---------------------------- | ------------------------------------ |
| `orchestrator`      | Orchestrates all agents      | Building complete features           |
| `screen-builder`    | Screen creation workflow     | Creating new screens (ui + routes)   |
| `building-features` | Feature implementation guide | Adding screens, endpoints, tables    |
| `frontend-designer` | Designs UI/UX                | Need component specs, layouts, flows |
| `backend-developer` | Implements APIs              | Need oRPC contracts, routes, actions |
| `web-developer`     | Implements web frontend      | Need Next.js pages, shared screens   |
| `mobile-developer`  | Implements mobile frontend   | Need Expo screens, native features   |
| `test-engineer`     | Writes tests                 | Need API tests, component tests      |
| `code-reviewer`     | Reviews code quality         | Before merging, after implementation |
| `security-reviewer` | Reviews security             | Auth features, data handling         |
| `feature-flags`     | Feature flags & experiments  | A/B tests, gradual rollouts, surveys |
| `i18n-manager`      | Internationalization         | Adding translations, new languages   |

## Shared Rules (Apply to ALL Skills)

These rules are referenced by individual skills. They are the single source of truth.

### Type Safety

- No `any` types anywhere — use `unknown` with type guards
- No `@ts-nocheck` — fix the types instead
- `@ts-expect-error` only with explanation comment
- Catch blocks: `catch (err: unknown)` not `catch (err: any)`
- Database queries must have typed returns
- Run `pnpm typecheck` before any handoff

### i18n

- ALL user-facing text uses i18n: UI text, error messages, emails, notifications, toasts, validation
- Internal stays English: console logs, analytics events, database fields, code comments
- Add keys to English first (`packages/i18n/src/locales/en/`), then ALL other languages
- API errors use i18n keys: `throwError("FORBIDDEN", "errors.forbidden.noPermission")`
- See `i18n-manager` skill for translation management

### Screens

- ALL screens in `packages/ui/src/screens/{auth,private,public}/`
- Apps only contain thin routing wrappers
- Never create screens in `apps/web/` or `apps/mobile/`

### Error States

Use shared components from `@app/components`:

- `NetworkError` — offline/network errors
- `GeneralError` — API errors (supports `compact` mode for inline)
- `EmptyState` — empty lists with icon, title, message, action
- Presets: `EmptyList`, `EmptySearchResults`, `EmptyNotifications`

### Responsive Design

ALL screens must work on all device sizes using `useWindowDimensions`:

- Small phone (<380px): reduced padding, smaller fonts
- Large phone (380-768px): standard layout
- Tablet/Desktop (≥768px): max-width container, multi-column where appropriate

### Mobile Auth

Mobile MUST pass native `signOut` from `@app/auth/client/native` to shared screens. Web and mobile auth clients are separate Better Auth instances.

## Code Locations

| What                  | Where                                                  |
| --------------------- | ------------------------------------------------------ |
| Enums (SSOT)          | `packages/config/src/enums/`                           |
| oRPC Contracts        | `packages/core-contract/src/contracts/`                |
| API Routes (public)   | `apps/api/src/routes/public/<domain>.routes.ts`        |
| API Routes (private)  | `apps/api/src/routes/private/<domain>.routes.ts`       |
| API Routes (admin)    | `apps/api/src/routes/admin/<domain>.routes.ts`         |
| Services              | `apps/api/src/services/<domain>.service.ts`            |
| Database Schema       | `packages/database/src/schema/tables/`                 |
| Shared Screens (auth) | `packages/ui/src/screens/auth/`                        |
| Shared Screens (app)  | `packages/ui/src/screens/private/`                     |
| Shared Hooks          | `packages/ui/src/hooks/`                               |
| Error/Empty States    | `packages/components/src/ErrorStates/`                 |
| Web Routes            | `apps/web/src/app/(private)/` and `(auth)/`            |
| Mobile Routes         | `apps/mobile/src/app/(private)/` and `(auth)/`         |
| Translations          | `packages/i18n/src/locales/{en,es}/`                   |
| Tests                 | `apps/api/src/__tests__/`, `packages/ui/**/__tests__/` |

## Skill Selection Guide

```
I need to...
├── Build a complete feature end-to-end → orchestrator
├── Create a new screen (ui + routes)   → screen-builder
├── Add a single screen/endpoint/table  → building-features
├── Implement API endpoints             → backend-developer
├── Implement web frontend              → web-developer
├── Implement mobile frontend           → mobile-developer
├── Design UI/UX before implementation  → frontend-designer
├── Write tests for implementation      → test-engineer
├── Review code before merge            → code-reviewer
├── Security audit                      → security-reviewer
├── Add translations or new language    → i18n-manager
└── Add feature flags/A/B tests         → feature-flags
```

## Customizing Your Skill Set

This starter ships skills tuned for _this_ stack (Fastify + oRPC, Next.js, Expo, Drizzle, i18n, PostHog). Reshape it for your product — add, remove, and swap skills freely. For the long-form walkthrough (worked examples, hooks, settings), see [`docs/CUSTOMIZING-SKILLS.md`](../../docs/CUSTOMIZING-SKILLS.md).

### Anatomy of a skill

A skill is one directory holding a `SKILL.md`: `.claude/skills/<name>/SKILL.md`. The Markdown body is the how-to Claude reads when the skill activates; the YAML frontmatter controls _how_ it activates and runs.

| Frontmatter key            | Required | What it does                                                                                                |
| -------------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `name`                     | Yes      | Invocable name. **Must match the directory** and every reference in the docs.                               |
| `description`              | Yes      | Trigger. Start with `Use when …` and name concrete conditions — this is how Claude decides to auto-load it. |
| `allowed-tools`            | No       | Restrict tools. Omit `Edit`/`Write`/`Bash` to make a skill read-only (e.g. reviewers, designers).           |
| `context: fork`            | No       | Run the skill in an isolated subagent so its work doesn't consume the main context (e.g. reviewers).        |
| `disable-model-invocation` | No       | `true` = never auto-triggers; only runs when explicitly asked. Used by `orchestrator`.                      |
| `model`                    | No       | Pin a cheaper/faster model (e.g. `haiku`) for narrow skills.                                                |

Minimal template:

```yaml
---
name: my-skill
description: Use when [specific, concrete trigger conditions]
# allowed-tools: Read, Glob, Grep     # optional — read-only skill
# context: fork                        # optional — isolated subagent
# disable-model-invocation: true       # optional — explicit-only
---

# My Skill

What this skill does. Reference shared rules:

> **Shared rules apply:** See README for type safety, i18n, screens, error states, and responsive design.
```

### Add a skill

1. `mkdir .claude/skills/<name>` and write `SKILL.md` with the frontmatter above (`name` = `<name>`).
2. Add a row to the **Available Skills** table (and the **Skill Selection Guide**) here.
3. Add a row to the skills table in the root `CLAUDE.md`.
4. Reference the **Shared Rules** section instead of restating type-safety/i18n/error rules.

### Remove a skill

Deleting a platform/domain you don't use (e.g. `mobile-developer` for a web-only product):

1. `rm -rf .claude/skills/<name>`.
2. Remove its rows from this README (table + selection guide).
3. Remove its row from the `CLAUDE.md` skills table.
4. Drop any mention from `orchestrator/SKILL.md`'s pipeline (see below).

### Swap / rename a skill

A skill name lives in **three** places — keep them in sync or references break:

1. The skill's own frontmatter `name:` (must equal its directory name).
2. The **Available Skills** table in this README.
3. The skills table in the root `CLAUDE.md`.

Rename the directory to match the new `name`, then update the two tables. (This is exactly the `build-feature` → `orchestrator` fix that made the name match its directory.)

### The orchestrator pipeline

`orchestrator/SKILL.md` is the conductor — it dispatches the other skills in phases (design → backend → web + mobile → tests → review → security). It's `disable-model-invocation: true`, so it only runs when you explicitly ask to "build a feature." To retune the pipeline for your stack, edit the **Pipeline** and **Quick Builds** sections of that file: drop phases for skills you removed, reorder, or change which run in parallel.

### Skills vs. rules vs. commands

Three complementary mechanisms — edit the right one:

- **Skills** (`.claude/skills/*/SKILL.md`) — _how to do a task_ in a domain. Loaded on demand when the `description` trigger matches (or on explicit request). Edit these to teach Claude a workflow.
- **Rules** (`.claude/rules/*.md`) — _always-on constraints_, auto-scoped by an `Applies to:` glob at the top of each file (e.g. `Applies to: packages/ui/**`). Whenever Claude touches a matching path, the rule applies. Edit the glob to point at _your_ package paths; edit the bullets to change the constraints.
- **Commands** (`.claude/commands/*.md`) — _slash commands_ (`/new-endpoint`, `/db-migration`) — repeatable step-by-step recipes you invoke by name, with `$ARGUMENTS` passed in. Edit these for your team's routine multi-step chores.

### Recommended starter customizations

- [ ] Delete skills for platforms you aren't shipping (e.g. `mobile-developer` if web-only) and prune the orchestrator pipeline to match.
- [ ] Rewrite each rule's `Applies to:` glob and bullets to your actual package paths and conventions.
- [ ] Update the **Code Locations** table above and in `CLAUDE.md` to your directory layout.
- [ ] Rewrite skill bodies to reference your libraries (swap Fastify/oRPC/Drizzle/PostHog for your stack).
- [ ] Adjust the slash commands to your routine tasks; delete ones you won't use.
- [ ] Keep skill names in sync across the three reference points after every change.
