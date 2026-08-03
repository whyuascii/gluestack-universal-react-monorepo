/**
 * Notification Targets
 * Manage push notification subscription mapping and user activity tracking.
 *
 * Stack:
 * - Expo Push: expoPushToken (mobile push via better-notify custom transport)
 * - Web Push: VAPID subscriptions (delivered via better-notify built-in transport)
 *
 * Note: the notification_targets table stores a single expoPushToken and a
 * single web push (VAPID) subscription per user.
 */

import { db } from "@app/database";
import {
  notificationTargets,
  type NotificationTarget,
  type UpdateNotificationTarget,
  type WebPushSubscription,
} from "@app/database";
import { eq } from "drizzle-orm";

/**
 * Get notification target for a user
 */
export async function getNotificationTarget(
  userId: string
): Promise<NotificationTarget | undefined> {
  return db.query.notificationTargets.findFirst({
    where: eq(notificationTargets.userId, userId),
  });
}

/**
 * Create or update notification target
 */
export async function upsertNotificationTarget(
  userId: string,
  data: Partial<UpdateNotificationTarget>
): Promise<NotificationTarget> {
  const existing = await getNotificationTarget(userId);

  if (existing) {
    // Update existing
    const [updated] = await db
      .update(notificationTargets)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(notificationTargets.id, existing.id))
      .returning();

    if (!updated) {
      throw new Error("Failed to update notification target");
    }

    return updated;
  }

  // Create new
  const [created] = await db
    .insert(notificationTargets)
    .values({
      userId,
      expoPushToken: data.expoPushToken,
      webPushSubscription: data.webPushSubscription,
      lastActiveAt: data.lastActiveAt || new Date(),
    })
    .returning();

  if (!created) {
    throw new Error("Failed to create notification target");
  }

  return created;
}

/**
 * Resolve the Expo push tokens for a user.
 * Returns an array so callers can treat multi-device the same way once the
 * schema supports it. Today the table stores at most one token per user.
 */
export async function getExpoPushTokens(userId: string): Promise<string[]> {
  const target = await getNotificationTarget(userId);
  return target?.expoPushToken ? [target.expoPushToken] : [];
}

/**
 * Clear an Expo push token that a transport reported as invalid
 * (e.g. Expo returned DeviceNotRegistered). Idempotent.
 */
export async function invalidateExpoPushToken(userId: string, token: string): Promise<void> {
  const target = await getNotificationTarget(userId);
  if (!target || target.expoPushToken !== token) {
    return;
  }
  await db
    .update(notificationTargets)
    .set({ expoPushToken: null, updatedAt: new Date() })
    .where(eq(notificationTargets.id, target.id));
}

/**
 * Resolve the web push (VAPID) subscriptions for a user.
 * Returns an array so callers can treat multi-device the same way once the
 * schema supports it. Today the table stores at most one subscription per user.
 */
export async function getWebPushSubscriptions(userId: string): Promise<WebPushSubscription[]> {
  const target = await getNotificationTarget(userId);
  return target?.webPushSubscription ? [target.webPushSubscription] : [];
}

/**
 * Update last active timestamp for a user
 */
export async function updateLastActive(userId: string): Promise<void> {
  await upsertNotificationTarget(userId, {
    lastActiveAt: new Date(),
  });
}

/**
 * Check if user is currently active
 * @param userId User ID
 * @param thresholdSeconds How many seconds ago to consider "active" (default: 120)
 */
export async function isUserActive(
  userId: string,
  thresholdSeconds: number = 120
): Promise<boolean> {
  const target = await getNotificationTarget(userId);

  if (!target?.lastActiveAt) {
    return false;
  }

  const thresholdMs = thresholdSeconds * 1000;
  const timeSinceActive = Date.now() - target.lastActiveAt.getTime();

  return timeSinceActive < thresholdMs;
}
