# Notifications Guide

Complete reference for the notification system in this boilerplate.

## Overview

The notification system is **fully self-hosted** - there is no third-party inbox
SaaS and no external workflow engine. It has two halves:

- **In-app inbox (self-hosted)** - Notifications are persisted in PostgreSQL and
  served over oRPC (`inbox`, `unreadCount`, `markAsRead`, `markAllAsRead`,
  `archive`). PostgreSQL is the source of truth for the inbox and user preferences.
- **Real-time delivery** - An in-memory **SSE (Server-Sent Events)** endpoint,
  `GET /api/notifications/stream`, pushes new notifications to connected clients
  instantly. It runs in a single API process; scaling beyond one instance
  requires a shared pub/sub (e.g. Redis) behind the stream.
- **Send layer (better-notify)** - Outbound email and web push are handled by the
  [`better-notify`](https://www.npmjs.com/package/@betternotify/core) library
  (`@betternotify/core`, `@betternotify/email`, `@betternotify/resend`,
  `@betternotify/webpush`). Email goes out via **Resend**; web push via **VAPID**.
- **Expo Push** - Mobile push notifications via `expo-server-sdk` (Firebase/APNs
  under the hood).

The push side sits behind a provider-agnostic `PushProvider` interface, selected
by the `NOTIFICATION_PROVIDER` env var (`"betternotify"` default, or `"none"` to
disable outbound delivery). i18n is resolved **server-side** into a pre-translated
title and body before anything is stored or sent.

**Note:** better-notify is a library, not a hosted service - it needs no API key
of its own. Transactional auth emails are still handled by `@app/mailer` (Resend).

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Notification Flow                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Action emits event → Handler calls notify() → Persist + fan-out            │
│       ↓                        ↓                         ↓                   │
│  emit("invite.sent")    db.insert(notifications)   SSE → In-app inbox/toast │
│                                ↓                   better-notify → email     │
│                         @app/notifications          + VAPID web push        │
│                                                     Expo → Mobile push       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Package Structure

```
packages/notifications/
├── src/
│   ├── index.ts                    # Client exports        (`@app/notifications`)
│   ├── server.ts                   # Server exports        (`@app/notifications/server`)
│   ├── notify.ts                   # Core notify() function (persist + fan-out)
│   ├── config/
│   │   └── index.ts                # Env-driven configuration (NOTIFICATION_PROVIDER, VAPID, …)
│   ├── providers/
│   │   ├── push/
│   │   │   ├── types.ts            # PushProvider interface
│   │   │   ├── factory.ts          # Selects provider from NOTIFICATION_PROVIDER
│   │   │   ├── betternotify.ts     # better-notify (Resend email + VAPID web push)
│   │   │   ├── expo.ts             # Expo Push (mobile) via expo-server-sdk
│   │   │   └── noop.ts             # No-op ("none") for testing / disabled delivery
│   │   ├── NotificationProvider.tsx         # Shared interface
│   │   ├── NotificationProvider.web.tsx     # Web provider (SSE + service worker)
│   │   └── NotificationProvider.native.tsx  # Mobile provider (Expo)
│   ├── services/
│   │   ├── topics.ts               # Multi-tenant topic/broadcast helpers
│   │   └── marketing.ts            # Marketing campaigns
│   ├── hooks/
│   │   └── usePushNotifications.ts # Permission and subscription state
│   └── db/                         # Database operations (inbox, targets, preferences, deliveries)
```

## Configuration

### Environment Variables

All notification env vars are **optional** - the inbox and SSE stream work with
none of them set. They only enable outbound delivery (email/push).

```bash
# Provider selection (default "betternotify"; use "none" to disable delivery)
NOTIFICATION_PROVIDER=betternotify

# Sender identity for notification email (email itself uses RESEND_API_KEY)
NOTIFICATION_FROM_EMAIL=notifications@example.com
NOTIFICATION_FROM_NAME="My App"

# Web push (VAPID). Fails open when unset. Generate with:
#   npx web-push generate-vapid-keys
VAPID_PUBLIC_KEY=your-public-key
VAPID_PRIVATE_KEY=your-private-key
VAPID_SUBJECT=mailto:you@example.com

# Web client - exposed to the browser service worker to subscribe (= VAPID_PUBLIC_KEY)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-public-key

# Mobile - optional Expo access token for higher rate limits + delivery receipts
EXPO_ACCESS_TOKEN=your-expo-access-token
```

### Setup

There is **no dashboard to configure** - no accounts, applications, or workflows
to create. To enable delivery:

1. **Email** - set `RESEND_API_KEY` (shared with `@app/mailer`) plus
   `NOTIFICATION_FROM_EMAIL` / `NOTIFICATION_FROM_NAME`. better-notify sends
   through Resend.
2. **Web push** - generate a VAPID keypair (`npx web-push generate-vapid-keys`)
   and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, and
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. If VAPID is unset, web push is skipped
   (fail-open) while the inbox and email keep working.
3. **Mobile push** - Expo Push works out of the box on a physical device;
   `EXPO_ACCESS_TOKEN` is optional.

## Mobile Setup

### Expo Configuration

The mobile app uses Expo Push Notifications, which work with both Firebase (Android) and APNs (iOS) automatically.

**app.config.js:**

```javascript
{
  expo: {
    // ... other config
    ios: {
      infoPlist: {
        UIBackgroundModes: ["remote-notification"]
      }
    },
    android: {
      useNextNotificationsApi: true
    }
  }
}
```

### Provider Setup

```tsx
// apps/mobile/src/app/_layout.tsx
import { NotificationProvider } from "@app/notifications";

export default function RootLayout() {
  const { data: session } = useSession();

  return <NotificationProvider userId={session?.user?.id}>{/* ... */}</NotificationProvider>;
}
```

### Request Permission

```tsx
import { useNotificationContext } from "@app/notifications";

function NotificationSettings() {
  const { permission, requestPermission, isSubscribed } = useNotificationContext();

  if (permission === "granted") {
    return <Text>Notifications enabled</Text>;
  }

  return <Button onPress={requestPermission}>Enable Notifications</Button>;
}
```

## Web Setup

### Provider Setup

```tsx
// apps/web/src/app/providers.tsx
import { NotificationProvider } from "@app/notifications";

export function Providers({ children, session }) {
  return <NotificationProvider userId={session?.user?.id}>{children}</NotificationProvider>;
}
```

### Request Permission (Web)

```tsx
import { useNotificationContext } from "@app/notifications";

function NotificationBanner() {
  const { permission, requestPermission } = useNotificationContext();

  if (permission === "granted" || permission === "denied") {
    return null;
  }

  return (
    <Banner>
      <Text>Enable notifications to stay updated</Text>
      <Button onPress={requestPermission}>Enable</Button>
    </Banner>
  );
}
```

## Sending Notifications

### Using the Event System (Recommended)

The cleanest way to send notifications is through the event system:

```typescript
// apps/api/src/services/invites.service.ts
import { emit } from "../lib/events";

export class InviteService {
  static async send(input, context) {
    // ... create invite logic

    // Emit event - notification handler will create the notification
    emit("invite.sent", {
      inviteId: invite.id,
      inviterUserId: context.user.id,
      inviterName: context.user.name,
      email: inviteeEmail,
      tenantId: tenant.id,
      tenantName: tenant.name,
    });

    return invite;
  }
}
```

Then handle in `apps/api/src/lib/notification-handlers.ts`:

```typescript
const handlers = {
  "invite.sent": async ({ inviterUserId, email, tenantName, tenantId }) => {
    await sendNotification({
      recipientUserId: inviterUserId,
      tenantId,
      type: "member_invited",
      title: "Invite sent!",
      body: `Your invitation to ${email} for ${tenantName} was sent.`,
      data: { email, tenantName },
    });
  },
};
```

### Direct API Usage

For cases where you need more control:

```typescript
import { notify } from "@app/notifications/server";

// Send to specific user
await notify({
  recipientUserId: userId,
  tenantId: "tenant-123",
  type: "member_joined",
  title: "New member joined!",
  body: "Someone joined your group.",
  deepLink: "/nest/tenant-123",
  data: { userName: "John" },
});
```

### Available Notification Types

```typescript
type NotificationType =
  | "member_joined" // Someone joined the group
  | "member_invited" // Invitation was sent
  | "member_left" // Someone left the group
  | "mention" // User was mentioned
  | "comment" // New comment
  | "task_assigned" // Task was assigned
  | "reminder" // Scheduled reminder
  | "announcement" // Group announcement
  | "settings_changed"; // Settings were updated
```

## Multi-Tenant Topics

For tenant-scoped broadcasts (notify all members of a group):

```typescript
import {
  createTenantTopic,
  addUserToTenant,
  removeUserFromTenant,
  notifyTenant,
} from "@app/notifications/server";

// When tenant is created
await createTenantTopic(provider, tenantId, tenantName);
await addUserToTenant(provider, tenantId, ownerUserId);

// When member joins
await addUserToTenant(provider, tenantId, newMemberId);

// When member leaves
await removeUserFromTenant(provider, tenantId, memberId);

// Broadcast to all members
await notifyTenant(provider, tenantId, {
  title: "New Announcement",
  body: "Important update for all members.",
  type: "announcement",
});
```

## Real-Time In-App Notifications

The SSE stream provides instant delivery for in-app notifications:

```typescript
// Frontend - Subscribe to real-time notifications
import { useNotificationStream, useUnreadCount } from "@app/ui";

function NotificationBell() {
  const { data: unread } = useUnreadCount();

  // Connect to SSE stream
  useNotificationStream({
    enabled: isAuthenticated,
    onNotification: (notification) => {
      // Show toast
      toast(notification.title);
      // Invalidate unread count
      queryClient.invalidateQueries(["notifications", "unread"]);
    },
  });

  return <Badge count={unread?.count} />;
}
```

## User Preferences

Users can control which notification types they receive:

```typescript
// Get preferences
const prefs = await getNotificationPreferences(userId, tenantId);

// Update preferences
await updateNotificationPreferences(userId, tenantId, {
  inApp: true,
  push: false,
  email: true,
});
```

The `notify()` function automatically respects these preferences.

## Database Schema

The notification system uses these tables:

```typescript
// notifications - Main inbox
{
  id: uuid,
  recipientUserId: uuid,
  actorUserId: uuid,      // Who triggered this notification
  tenantId: uuid,
  type: notificationType,
  title: string,
  body: string,
  deepLink: string,
  data: jsonb,
  readAt: timestamp,
  archivedAt: timestamp,
  createdAt: timestamp,
}

// notification_preferences - User settings per tenant
{
  id: uuid,
  userId: uuid,
  tenantId: uuid,
  category: string,
  inApp: boolean,
  push: boolean,
  email: boolean,
}

// notification_targets - Push registration (one row per device/browser)
{
  id: uuid,
  userId: uuid,
  platform: enum("web", "ios", "android"),
  expoPushToken: string,        // mobile (Expo Push)
  webPushSubscription: jsonb,   // web (VAPID endpoint + p256dh/auth keys)
  active: boolean,
}

// notification_deliveries - Delivery tracking
{
  id: uuid,
  notificationId: uuid,
  channel: enum("in_app", "push", "email"),
  status: enum("pending", "sent", "delivered", "failed"),
  sentAt: timestamp,
  deliveredAt: timestamp,
  failureReason: string,
}
```

## Testing

### Development Mode

In development, notifications are still persisted to the inbox and streamed over
SSE. Outbound push/email is skipped (logged to console) unless the relevant
provider config is set (`NOTIFICATION_PROVIDER`, VAPID keys, `RESEND_API_KEY`):

```typescript
// Check if push provider is initialized
import { isPushProviderInitialized } from "@app/notifications/server";

if (isPushProviderInitialized()) {
  // Send real push notifications
} else {
  // Log to console only
}
```

### Testing Push on Device

Expo Push notifications require a physical device:

```bash
# Build development client
eas build --profile development --platform ios
eas build --profile development --platform android
```

### Test Notification Endpoint

The API includes a test endpoint:

```typescript
// POST /rpc/notifications/send-test
// Requires authentication
// Sends a test notification to the authenticated user
```

## Troubleshooting

### Push not received (Mobile)

1. Ensure you're using a physical device (simulators don't support push)
2. Check that `expoPushToken` is registered in `notification_targets`
3. Confirm `NOTIFICATION_PROVIDER` is `betternotify` (not `none`)
4. Check the `notification_deliveries` table for `failed` rows and their reason

### Web notifications not working

1. Ensure site is HTTPS (required for the Notification + Push APIs)
2. User must explicitly grant permission
3. Confirm `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   are set (web push fails open and is skipped when unset)
4. Check browser notification settings and that the service worker registered

### SSE not connecting

1. Verify user is authenticated
2. Check API CORS settings include your frontend origin
3. Look for connection errors in browser console

## Best Practices

1. **Use events for notifications** - Emit events in actions, handle in notification-handlers.ts
2. **Respect user preferences** - The `notify()` function handles this automatically
3. **Include deep links** - Help users navigate to relevant content
4. **Batch when appropriate** - Use batched notifications for high-frequency events
5. **Test on real devices** - Push notifications require physical devices
6. **Keep messages concise** - Title < 50 chars, body < 150 chars

## Next Steps

- **[EMAIL.md](./EMAIL.md)** - Transactional email notifications
- **[ANALYTICS.md](./ANALYTICS.md)** - Track notification engagement
- **[better-notify](https://www.npmjs.com/package/@betternotify/core)** - Send-layer library (email + web push)
- **[web-push / VAPID](https://web.dev/articles/push-notifications-overview)** - Web push background
- **[Expo Push Docs](https://docs.expo.dev/push-notifications/overview/)** - Expo Push documentation
