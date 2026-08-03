import { pgTable, text, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { user } from "../auth/user";

/**
 * Web push (VAPID) subscription payload as produced by the browser
 * PushManager.subscribe() call.
 */
export interface WebPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * Notification Targets table
 * Maps users to push notification provider identities
 *
 * Stack:
 * - Expo Push: expoPushToken (mobile push via Firebase/APNs)
 * - Web Push: webPushSubscription (VAPID subscription for browser push)
 */
export const notificationTargets = pgTable(
  "notification_targets",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    // Expo push token for mobile apps (delivered via Firebase/APNs)
    expoPushToken: text("expo_push_token"),

    // Web push (VAPID) subscription for browser push
    webPushSubscription: jsonb("web_push_subscription").$type<WebPushSubscription>(),

    // Activity tracking for smart notification routing
    lastActiveAt: timestamp("last_active_at"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("notification_targets_user_id_idx").on(table.userId)]
);
