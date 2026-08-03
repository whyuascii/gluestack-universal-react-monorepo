# Sub-project #2 — API Restructure (Design)

**Date:** 2026-08-03
**Parent:** [shell-modernization](./2026-08-03-shell-modernization-design.md)
**Branch:** `chore/shell-modernization`

## Goal

Adopt RescueShift's API layout in the base shell: split the monolithic oRPC route files
by domain and consolidate everything under `apps/api/src/routes/`, renaming `actions/ →
services/`. Establishes the one-file-per-domain convention so the API scales past a handful
of endpoints. Behavior is unchanged — this is structural only.

## Current base state

- `orpc-routes/` — oRPC procedures in 3 monolithic files: `private/index.ts` (472 lines),
  `admin/index.ts` (392), `public/index.ts` (135), plus `index.ts` (router builder) and
  `_implementer.ts`.
- `routes/` — Fastify layer: `index.ts` (default-exported `attachRoutes`) + `webhooks/`.
- `actions/*.ts` — static-class business logic (`export class MeActions {}`), one file per
  domain, consumed **only** by the three orpc-routes files.

## Target (mirrors RescueShift)

```
apps/api/src/
├── services/                    # was actions/
│   ├── <domain>.service.ts      # export class MeService {} (renamed from XActions)
│   └── ...
└── routes/
    ├── _implementer.ts          # moved from orpc-routes/_implementer.ts
    ├── index.ts                 # oRPC router builder (was orpc-routes/index.ts)
    ├── fastify-handlers.ts      # was routes/index.ts (default-export attachRoutes)
    ├── webhooks/                # unchanged
    ├── private/
    │   ├── <domain>.routes.ts   # procedures for one domain
    │   └── index.ts             # assembles `privateRoutes` from domain files
    ├── admin/  (same shape)
    └── public/ index.ts
```

`handler.ts` imports `router` from `./routes` (was `./orpc-routes`). `app.ts` imports
`attachRoutes` from `./routes/fastify-handlers` (was `./routes`). `orpc-routes/` is deleted.

## Execution — two verifiable stages, each committed green

### Stage A — `actions/ → services/` (contained)

1. `git mv apps/api/src/actions apps/api/src/services`; rename each `<domain>.ts →
<domain>.service.ts` (and `index.ts` stays `index.ts`).
2. Rename exported classes `XActions → XService` (static classes, static methods kept).
3. Update the 3 `orpc-routes/*` files' imports + call sites (`MeActions.get` →
   `MeService.get`). These are the only consumers.
4. `pnpm --filter api typecheck` green → commit `refactor(api): rename actions to services`.

### Stage B — split routes + consolidate under `routes/`

1. `routes/index.ts` (Fastify attach) → `routes/fastify-handlers.ts`; update `app.ts`
   import to `./routes/fastify-handlers`.
2. Move `orpc-routes/_implementer.ts → routes/_implementer.ts` and
   `orpc-routes/index.ts → routes/index.ts` (router builder); update `handler.ts` to import
   `router` from `./routes`.
3. Split `orpc-routes/private/index.ts` into `routes/private/<domain>.routes.ts` (one per
   domain key in `privateRoutes`) + `routes/private/index.ts` assembly. Each domain file
   imports `os` from `../_implementer`, its service from `../../services/<domain>.service`,
   and middleware from `../../middleware`. Preserve every procedure + middleware chain
   verbatim.
4. Same split for `admin/` and (lightly) `public/`.
5. Delete `orpc-routes/`.
6. `pnpm --filter api typecheck` green **and** boot check (`pnpm --filter api build` or a
   dev-server smoke start) → commit `refactor(api): split orpc routes by domain under routes/`.

## Guardrails

- **No behavior/signature changes** — pure move/rename/split. Route paths, middleware
  order, inputs/outputs identical.
- Domain boundaries come from the existing `privateRoutes`/`adminRoutes`/`publicRoutes`
  export keys — do not invent new groupings.
- Typecheck after each stage; never commit red. Verify the app still boots after Stage B
  (routes actually register).

## Success criteria

- `orpc-routes/` gone; `services/` + per-domain `routes/**/*.routes.ts` in place.
- `pnpm --filter api typecheck` green; API boots and serves the same routes.
- No contract or app (web/mobile) changes required — this is API-internal.
