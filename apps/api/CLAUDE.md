# API (apps/api)

Fastify 5 + oRPC API server at `:3030`.

## Route Organization

oRPC routes are organized by access level in `src/routes/`, one file per domain:

- `public/<domain>.routes.ts` - No auth (health, waitlist)
- `private/<domain>.routes.ts` - Auth required (me, settings, todos)
- `admin/<domain>.routes.ts` - Auth + admin role required

Each `<scope>/index.ts` assembles that scope's domain route files. `src/routes/index.ts`
is the oRPC **router builder** and `src/routes/_implementer.ts` exposes the shared `os`
implementer (import `os` from `../_implementer`). The Fastify/HTTP layer (health, SSE,
webhooks) lives in `src/routes/fastify-handlers.ts` + `src/routes/webhooks/`.

Business logic lives in `src/services/<domain>.service.ts` as an `XService` class
with static methods (e.g. `src/services/me.service.ts` exports `class MeService`).

Enums are a single source of truth in `@app/config` (`packages/config/src/enums/`) —
never inline `z.enum([...])` or `as const` arrays; import the shared array
(`z.enum(adminRoles)`, `text("role").$type<AdminRole>()`).

## API Pattern

```typescript
// 1. Enums (packages/config/src/enums/example.ts) — if the domain needs one
export const exampleStatuses = ["draft", "published"] as const;
export type ExampleStatus = (typeof exampleStatuses)[number];

// 2. Contract (packages/core-contract/src/contracts/example.ts)
export const exampleContract = {
  create: oc
    .route({ method: "POST", path: "/examples" })
    .input(z.object({ name: z.string(), status: z.enum(exampleStatuses) }))
    .output(z.object({ id: z.string() })),
};

// 3. Service (apps/api/src/services/example.service.ts)
export class ExampleService {
  static async create(input, context: AuthContext) {
    return db.insert(examples).values(input).returning();
  }
}

// 4. Route (apps/api/src/routes/private/example.routes.ts)
import { os } from "../_implementer";
import { ExampleService } from "../../services/example.service";

const create = os.example.create
  .use(authMiddleware)
  .handler(({ input, context }) => ExampleService.create(input, context));
```

## Middleware Stack

```typescript
.use(authMiddleware)                         // 1. Auth required
.use(tenantMiddleware)                       // 2. Tenant membership
.use(createRBACMiddleware("task", "create")) // 3. Permission check
.use(requireFeature("bulkExport"))           // 4. Subscription feature gate
```

## Notifications

Self-hosted: no external service to run locally. To send a notification, emit an
event in a service and handle it in `src/lib/notification-handlers.ts`, or call
`notify()` from `@app/notifications/server` directly. `notify()` persists the row
to the inbox (Postgres) and fans out over the channels the recipient has enabled:

- **In-app** - pushed to connected clients over SSE at `GET /api/notifications/stream`
  (in-memory, single API process; a shared pub/sub is needed to scale past one instance)
- **Email / web push** - via the better-notify send layer (Resend + VAPID)
- **Mobile push** - via Expo Push (`expo-server-sdk`)

Delivery is gated by `NOTIFICATION_PROVIDER` (`betternotify` default | `none`).
The inbox and SSE stream work even with no provider config set.
