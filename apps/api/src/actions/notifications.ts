/**
 * Notification Actions
 *
 * Business logic for notification inbox management.
 * Uses NotificationQueries for database operations.
 * Publishes SSE events for real-time sync across clients.
 */

import {
  NotificationQueries,
  db,
  notificationTargets,
  notifications,
  eq,
  type Notification,
} from "@app/database";
import { upsertNotificationTarget, getProviderType } from "@app/notifications/server";
import type { AuthContext } from "../middleware";
import { notificationStream } from "../lib/notification-stream";

interface GetInboxInput {
  cursor?: string;
  limit?: number;
}

interface MarkAsReadInput {
  notificationId: string;
}

interface ArchiveInput {
  notificationId: string;
}

interface WebPushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

interface RegisterPushTokenInput {
  token?: string;
  platform: "ios" | "android" | "web";
  isExpoPushToken?: boolean;
  webPushSubscription?: WebPushSubscriptionInput;
}

interface RemovePushTokenInput {
  platform: "ios" | "android" | "web";
}

export class NotificationActions {
  /**
   * Get paginated inbox for the current user
   */
  static async getInbox(input: GetInboxInput, context: AuthContext) {
    return NotificationQueries.getInbox(context.user.id, {
      cursor: input.cursor,
      limit: input.limit,
    });
  }

  /**
   * Get unread notification count for the current user
   */
  static async getUnreadCount(context: AuthContext) {
    const count = await NotificationQueries.getUnreadCount(context.user.id);
    return { count };
  }

  /**
   * Mark a single notification as read
   */
  static async markAsRead(input: MarkAsReadInput, context: AuthContext) {
    await NotificationQueries.markAsRead(input.notificationId, context.user.id);
    // Notify other connected clients
    notificationStream.publishRead(context.user.id, input.notificationId);
    return { success: true };
  }

  /**
   * Mark all notifications as read
   */
  static async markAllAsRead(context: AuthContext) {
    await NotificationQueries.markAllAsRead(context.user.id);
    // Notify other connected clients to refresh
    notificationStream.publishRefresh(context.user.id);
    return { success: true };
  }

  /**
   * Archive a notification (hide from inbox)
   */
  static async archive(input: ArchiveInput, context: AuthContext) {
    await NotificationQueries.archive(input.notificationId, context.user.id);
    // Notify other connected clients
    notificationStream.publishArchived(context.user.id, input.notificationId);
    return { success: true };
  }

  /**
   * Send a test in-app notification to the current user.
   *
   * Writes a row to the self-hosted inbox and publishes it on the SSE stream so
   * the Bell/Inbox UI shows it live. No external notification service is involved.
   */
  static async sendTestNotification(
    context: AuthContext
  ): Promise<{ success: boolean; messageId?: string; error?: string; configured: boolean }> {
    const userId = context.user.id;

    try {
      const [notification] = await db
        .insert(notifications)
        .values({
          recipientUserId: userId,
          actorUserId: userId,
          type: "test",
          title: "Test Notification",
          body: "This is a test notification. If you can see it, the in-app inbox is working.",
          deepLink: "/dashboard",
          data: { type: "test", timestamp: new Date().toISOString() },
        })
        .returning();

      if (!notification) {
        return { success: false, configured: true, error: "Failed to create test notification" };
      }

      // Push to SSE stream for real-time delivery
      notificationStream.publish(userId, notification as Notification);

      return {
        success: true,
        configured: true,
        messageId: notification.id,
      };
    } catch (error) {
      console.error("[Notifications] Failed to send test notification");
      return {
        success: false,
        configured: true,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      };
    }
  }

  // =========================================================================
  // Push Provider Integration
  // =========================================================================

  /**
   * Register a push target for the current user.
   *
   * - "ios" / "android": stores the Expo push token in notification_targets.
   * - "web": stores the VAPID web push subscription in notification_targets.
   *
   * The better-notify delivery layer resolves these targets from the DB when
   * sending; there is no external subscriber store to register with.
   */
  static async registerPushToken(input: RegisterPushTokenInput, context: AuthContext) {
    const userId = context.user.id;

    try {
      if (input.platform === "web") {
        if (!input.webPushSubscription) {
          throw new Error("webPushSubscription is required for platform 'web'");
        }
        await upsertNotificationTarget(userId, {
          webPushSubscription: input.webPushSubscription,
          lastActiveAt: new Date(),
        });
      } else {
        if (!input.token) {
          throw new Error("token is required for platform 'ios' or 'android'");
        }
        await upsertNotificationTarget(userId, {
          expoPushToken: input.token,
          lastActiveAt: new Date(),
        });
      }

      return { success: true };
    } catch (error) {
      console.error("[Notifications] Failed to register push token");
      throw error;
    }
  }

  /**
   * Remove a push target for the current user.
   *
   * Clears the Expo push token or the web push subscription in the DB.
   */
  static async removePushToken(input: RemovePushTokenInput, context: AuthContext) {
    const userId = context.user.id;

    try {
      const target = await db.query.notificationTargets.findFirst({
        where: eq(notificationTargets.userId, userId),
      });

      if (target) {
        await db
          .update(notificationTargets)
          .set(
            input.platform === "web"
              ? { webPushSubscription: null, updatedAt: new Date() }
              : { expoPushToken: null, updatedAt: new Date() }
          )
          .where(eq(notificationTargets.id, target.id));
      }

      return { success: true };
    } catch (error) {
      console.error("[Notifications] Failed to remove push token");
      throw error;
    }
  }

  /**
   * Get push provider configuration for client initialization
   */
  static async getProviderConfig(_context: AuthContext) {
    const provider = getProviderType();

    return {
      provider,
      appId: "",
    };
  }
}
