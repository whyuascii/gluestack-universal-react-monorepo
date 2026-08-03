/**
 * Notifications Routes
 *
 * In-app inbox, push token registration, and provider config endpoints.
 */

// Actions
import { NotificationService } from "../../services/notifications.service";

// Middleware
import { authMiddleware } from "../../middleware";

import { os } from "../_implementer";

// =============================================================================
// Notifications Domain
// =============================================================================

const notificationsInbox = os.private.notifications.inbox
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return NotificationService.getInbox(input || {}, context);
  });

const notificationsUnreadCount = os.private.notifications.unreadCount
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return NotificationService.getUnreadCount(context);
  });

const notificationsMarkAsRead = os.private.notifications.markAsRead
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return NotificationService.markAsRead(input, context);
  });

const notificationsMarkAllAsRead = os.private.notifications.markAllAsRead
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return NotificationService.markAllAsRead(context);
  });

const notificationsArchive = os.private.notifications.archive
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return NotificationService.archive(input, context);
  });

const notificationsSendTestNotification = os.private.notifications.sendTestNotification
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return NotificationService.sendTestNotification(context);
  });

const notificationsRegisterPushToken = os.private.notifications.registerPushToken
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return NotificationService.registerPushToken(input, context);
  });

const notificationsRemovePushToken = os.private.notifications.removePushToken
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return NotificationService.removePushToken(input, context);
  });

const notificationsGetProviderConfig = os.private.notifications.getProviderConfig
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return NotificationService.getProviderConfig(context);
  });

export const notificationsRoutes = {
  inbox: notificationsInbox,
  unreadCount: notificationsUnreadCount,
  markAsRead: notificationsMarkAsRead,
  markAllAsRead: notificationsMarkAllAsRead,
  archive: notificationsArchive,
  sendTestNotification: notificationsSendTestNotification,
  registerPushToken: notificationsRegisterPushToken,
  removePushToken: notificationsRemovePushToken,
  getProviderConfig: notificationsGetProviderConfig,
};
