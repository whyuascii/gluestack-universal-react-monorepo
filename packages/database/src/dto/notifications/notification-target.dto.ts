import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { notificationTargets } from "../../schema/tables";

// Web push (VAPID) subscription payload
export const WebPushSubscriptionSchema = z.object({
  endpoint: z.string(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
});
export type WebPushSubscription = z.infer<typeof WebPushSubscriptionSchema>;

// Base schemas from table
export const NotificationTargetSchema = createSelectSchema(notificationTargets, {
  webPushSubscription: WebPushSubscriptionSchema.nullable().optional(),
});
export const InsertNotificationTargetSchema = createInsertSchema(notificationTargets, {
  userId: z.string(),
  // Expo push token (for mobile push via Firebase/APNs)
  expoPushToken: z.string().optional(),
  // Web push (VAPID) subscription for browser push
  webPushSubscription: WebPushSubscriptionSchema.optional(),
  lastActiveAt: z.coerce.date().optional(),
});

export const UpdateNotificationTargetSchema = InsertNotificationTargetSchema.partial().omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type NotificationTarget = z.infer<typeof NotificationTargetSchema>;
export type InsertNotificationTarget = z.infer<typeof InsertNotificationTargetSchema>;
export type UpdateNotificationTarget = z.infer<typeof UpdateNotificationTargetSchema>;
