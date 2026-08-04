Create a new API endpoint following the monorepo convention.

Endpoint: $ARGUMENTS

Follow these steps in order:

1. Add any new enum arrays to `@app/config` (`packages/config/src/enums/<domain>.ts`) — never inline `z.enum([...])`/`as const`
2. Define oRPC contract in `packages/core-contract/src/contracts/private/features.ts` (or appropriate file)
3. Export from `packages/core-contract/src/router.ts`
4. Create service class in `apps/api/src/services/<name>.service.ts` (`XService`, static methods) with business logic
5. Add route handler in `apps/api/src/routes/private/<name>.routes.ts` with appropriate middleware (import `os` from `../_implementer`)
6. Create query/mutation hook in `packages/ui/src/hooks/`
7. Run `pnpm typecheck` to verify

Use the `backend-developer` skill for detailed patterns. Reference existing patterns in `apps/api/src/services/me.service.ts` and `apps/api/src/routes/private/me.routes.ts`.
