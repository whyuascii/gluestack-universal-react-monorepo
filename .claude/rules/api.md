# API Development Rules

Applies to: `apps/api/**`, `packages/core-contract/**`

- Always define oRPC contracts BEFORE implementing routes
- Business logic goes in `apps/api/src/services/<domain>.service.ts` as an `XService` class with static methods, NOT in route handlers
- oRPC routes live in `apps/api/src/routes/<scope>/<domain>.routes.ts` (`<scope>` ∈ `private`/`public`/`admin`); each `<scope>/index.ts` assembles its domain files
- Use `throwError()` from `lib/errors.ts` — never throw raw Error
- Import `os` from `../_implementer` (i.e. `apps/api/src/routes/_implementer.ts`), NOT from `@orpc/server`
- Enums are a single source of truth in `@app/config` (`packages/config/src/enums/`) — never write inline `z.enum([...])` or `as const` arrays; import the shared array and use `z.enum(adminRoles)`
- Middleware order: `authMiddleware` → `tenantMiddleware` → `createRBACMiddleware()` → `requireFeature()`
- Every private route must use at minimum `authMiddleware`
- Export new contracts from `packages/core-contract/src/router.ts`
