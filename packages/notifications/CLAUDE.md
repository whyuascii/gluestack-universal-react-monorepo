# Notifications (packages/notifications)

Self-hosted notification system. The in-app inbox lives in PostgreSQL and streams
over SSE; the send layer (email + push) is the **better-notify** library plus Expo
Push. No third-party inbox SaaS, no external workflow engine, no subscriber-hash.

## Exports

- `@app/notifications` (`.`) - client: providers, hooks, UI wiring
- `@app/notifications/server` (`./server`) - server: `notify()`, DB ops, push providers

## Server-Side

`notify()` persists the notification to the inbox, respects the user's per-tenant
preferences, and fans out across channels (SSE in-app, email, web/mobile push).
Pass a pre-translated `title`/`body` - i18n is resolved server-side.

```typescript
import { notify } from "@app/notifications/server";

await notify({
  recipientUserId: userId,
  tenantId,
  type: "member_invited",
  title: "Invite sent!",
  body: `Your invitation to ${email} was sent.`,
  deepLink: "/nest/" + tenantId,
  data: { email, tenantName },
});
```

## Client-Side

```typescript
import { useNotificationStream, useUnreadCount } from "@app/ui";
// Inbox data comes from oRPC: inbox / unreadCount / markAsRead / markAllAsRead / archive
// Real-time updates arrive over GET /api/notifications/stream (SSE)
```

## Send Layer (better-notify)

Providers sit behind a `PushProvider` interface selected by `NOTIFICATION_PROVIDER`
(`"betternotify"` default | `"none"`):

- `@betternotify/core` + `@betternotify/email` + `@betternotify/resend` - email via Resend
- `@betternotify/webpush` - web push via VAPID (fails open when VAPID keys unset)
- `expo-server-sdk` - mobile push via Expo

better-notify is a library, not a service - it needs no API key. Email reuses
`RESEND_API_KEY`. Web push needs `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` /
`VAPID_SUBJECT` (generate with `npx web-push generate-vapid-keys`).

## Database Tables

- `notifications` - inbox (source of truth)
- `notification_targets` - per-device push registrations (Expo token / web push subscription)
- `notification_preferences` - per-user, per-tenant channel toggles (inApp/push/email)
- `notification_deliveries` - per-channel delivery status + failure reasons

## Real-Time (SSE)

`GET /api/notifications/stream` is an in-memory SSE endpoint. It assumes a single
API process; scaling to multiple instances needs a shared pub/sub (e.g. Redis)
behind the stream.
