# @app/notifications

Cross-platform notification management with unified components, hooks, and
server-side utilities. Fully self-hosted: the in-app inbox lives in PostgreSQL and
streams over SSE, and the send layer (email + push) is the **better-notify**
library plus Expo Push. No third-party inbox SaaS, no external workflow engine.

- **UI Components:** NotificationBell, NotificationsInbox, NotificationList, NotificationItem
- **Client Hooks:** useNotificationList, useUnreadCount, useNotificationStream
- **Server:** `notify()`, push providers (better-notify / Expo), database operations

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Clients                               │
├─────────────────────────────┬───────────────────────────────┤
│           Web               │           Mobile              │
│   SSE stream + web push     │     SSE/poll + Expo Push      │
└─────────────┬───────────────┴───────────────┬───────────────┘
              │                               │
              ▼                               ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Server                                 │
│  notify() → persist to inbox → fan-out:                     │
│    • SSE (GET /api/notifications/stream) → in-app            │
│    • better-notify → Resend email + VAPID web push          │
│    • expo-server-sdk → mobile push                          │
└─────────────────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────┐
│                   Database (source of truth)                 │
│  notifications, notification_targets,                        │
│  notification_preferences, notification_deliveries           │
└─────────────────────────────────────────────────────────────┘
```

The push side sits behind a provider-agnostic `PushProvider` interface, selected
by `NOTIFICATION_PROVIDER` (`"betternotify"` default | `"none"`). i18n is resolved
server-side into a pre-translated `title`/`body` before persistence and delivery.

## Quick Start

### Client-Side (React)

```tsx
import {
  // Components
  NotificationBell,
  NotificationsInbox,
  // Hooks
  useNotificationList,
  useUnreadCount,
  useMarkAsRead,
  useNotificationStream,
  // Provider
  NotificationProvider,
} from "@app/notifications";

// Wrap your app
function App() {
  return (
    <NotificationProvider userId={user.id}>
      <YourApp />
    </NotificationProvider>
  );
}

// Display notification bell
function NavBar() {
  const { data } = useUnreadCount();
  const [isOpen, setIsOpen] = useState(false);

  return <NotificationBell unreadCount={data?.count ?? 0} onPress={() => setIsOpen(true)} />;
}

// Show notification inbox
function NotificationsModal() {
  const { data, isLoading, refetch } = useNotificationList();
  const { mutate: markAsRead } = useMarkAsRead();

  return (
    <NotificationsInbox
      notifications={data?.notifications ?? []}
      isLoading={isLoading}
      onMarkAsRead={markAsRead}
      onRefresh={refetch}
    />
  );
}

// Real-time updates via SSE
function NotificationListener() {
  useNotificationStream({
    enabled: true,
    onNotification: (notification) => {
      toast(notification.title);
    },
  });
  return null;
}
```

### Server-Side (API)

`notify()` persists the notification, respects the recipient's per-tenant
preferences, and fans it out across channels.

```typescript
import { notify, getPushProvider, getInbox, markAsRead } from "@app/notifications/server";

// Send a notification
await notify({
  recipientUserId: userId,
  tenantId,
  type: "member_joined",
  title: "New member joined!",
  body: "Alice joined your group.",
  deepLink: "/nest/" + tenantId,
  data: { userName: "Alice" },
});

// Get user's inbox
const inbox = await getInbox(userId, { limit: 20 });

// Send a push notification directly
const provider = getPushProvider();
await provider.sendPush({
  userId,
  title: "New message",
  body: "You have a new message",
});
```

## Environment Variables

All optional - the inbox + SSE stream work with none set. They only enable
outbound delivery.

```bash
# Provider selection (default betternotify; "none" disables delivery)
NOTIFICATION_PROVIDER=betternotify

# Notification email sender (email itself uses RESEND_API_KEY)
NOTIFICATION_FROM_EMAIL=notifications@example.com
NOTIFICATION_FROM_NAME="My App"

# Web push (VAPID) - generate with: npx web-push generate-vapid-keys
VAPID_PUBLIC_KEY=xxx
VAPID_PRIVATE_KEY=xxx
VAPID_SUBJECT=mailto:you@example.com
NEXT_PUBLIC_VAPID_PUBLIC_KEY=xxx   # same as VAPID_PUBLIC_KEY (browser subscribe)

# Mobile push (Expo) - optional access token for receipts/limits
EXPO_ACCESS_TOKEN=xxx
```

better-notify is a library, not a service - it needs no API key of its own.

## Exports

### Client Exports (`@app/notifications`)

```typescript
// UI Components
import {
  NotificationBell,
  NotificationItem,
  NotificationList,
  NotificationsInbox,
} from "@app/notifications";

// Hooks
import {
  useNotificationList,
  useUnreadCount,
  useMarkAsRead,
  useMarkAllAsRead,
  useArchiveNotification,
  useNotificationStream,
} from "@app/notifications";

// Provider
import { NotificationProvider } from "@app/notifications";

// Types
import type {
  AppNotification,
  NotificationBellProps,
  NotificationListProps,
} from "@app/notifications";
```

### Server Exports (`@app/notifications/server`)

```typescript
// Core API
import { notify, notifyMany } from "@app/notifications/server";

// Database operations
import {
  getInbox,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  getPreferences,
  upsertPreferences,
} from "@app/notifications/server";

// Push providers (better-notify + Expo, selected by NOTIFICATION_PROVIDER)
import {
  getPushProvider,
  initializePushProvider,
  createTenantTopic,
  notifyTenant,
} from "@app/notifications/server";
```

## Database Tables

| Table                      | Purpose                                                     |
| -------------------------- | ----------------------------------------------------------- |
| `notifications`            | Inbox rows (source of truth)                                |
| `notification_targets`     | Per-device push registration (Expo token / web push sub)    |
| `notification_preferences` | Per-user, per-tenant channel toggles (inApp / push / email) |
| `notification_deliveries`  | Per-channel delivery status + failure reasons               |

## Real-Time (SSE)

`GET /api/notifications/stream` is an in-memory SSE endpoint that pushes new
notifications to connected clients. It assumes a single API process; scaling to
multiple instances requires a shared pub/sub (e.g. Redis) behind the stream.

## Related

- [`packages/ui/src/screens/private/notifications/`](../ui/src/screens/private/notifications/) - NotificationsScreen
- [`docs/guides/NOTIFICATIONS.md`](../../docs/guides/NOTIFICATIONS.md) - Full setup guide
