# API (apps/api)

Fastify 5 + oRPC API server at `:3030`.

## Route Organization

Routes are organized by access level in `src/orpc-routes/`:

- `public/` - No auth (health, waitlist)
- `private/` - Auth required (me, settings, todos)
- `admin/` - Auth + admin role required

## API Pattern

```typescript
// 1. Contract (packages/core-contract/src/contracts/example.ts)
export const exampleContract = {
  create: oc
    .route({ method: "POST", path: "/examples" })
    .input(z.object({ name: z.string() }))
    .output(z.object({ id: z.string() })),
};

// 2. Action (apps/api/src/actions/example.ts)
export class ExampleActions {
  static async create(input, context: AuthContext) {
    return db.insert(examples).values(input).returning();
  }
}

// 3. Route (apps/api/src/orpc-routes/example.ts)
const create = os.example.create
  .use(authMiddleware)
  .handler(({ input, context }) => ExampleActions.create(input, context));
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
event in an action and handle it in `src/lib/notification-handlers.ts`, or call
`notify()` from `@app/notifications/server` directly. `notify()` persists the row
to the inbox (Postgres) and fans out over the channels the recipient has enabled:

- **In-app** - pushed to connected clients over SSE at `GET /api/notifications/stream`
  (in-memory, single API process; a shared pub/sub is needed to scale past one instance)
- **Email / web push** - via the better-notify send layer (Resend + VAPID)
- **Mobile push** - via Expo Push (`expo-server-sdk`)

Delivery is gated by `NOTIFICATION_PROVIDER` (`betternotify` default | `none`).
The inbox and SSE stream work even with no provider config set.
