/**
 * Server-side Notification API
 *
 * Use this in backend services (API, workers, etc.)
 * Excludes React components and hooks.
 *
 * @example
 * // Initialize push provider at app startup
 * import { initializePushProvider } from "@app/notifications/server";
 * await initializePushProvider();
 *
 * // Send notifications
 * import { getPushProvider, notify } from "@app/notifications/server";
 * const provider = getPushProvider();
 * await provider.sendPush({ userId, title, body });
 */

// Core API
export { notify, notifyMany } from "./notify";
export type { NotifyParams } from "./notify";

// Database operations
export {
  // Inbox
  getInbox,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  createInboxEntry,
  generateBatchKey,
  getBatchedNotifications,
  // Preferences
  getPreferences,
  upsertPreferences,
  initializeUserPreferences,
  // Targets
  updateLastActive,
  isUserActive,
  getNotificationTarget,
  upsertNotificationTarget,
  // Delivery
  logDelivery,
} from "./db";

// Push Provider System (better-notify delivery layer)
export {
  // Factory functions
  initializePushProvider,
  getPushProvider,
  isPushProviderInitialized,
  getProviderType,
  resetPushProvider,
  // Multi-tenant helpers
  createTenantTopic,
  addUserToTenant,
  removeUserFromTenant,
  notifyTenant,
  // Notification config
  getTenantTopicKey,
  getTenantIdFromTopicKey,
  createSubscriberData,
  getResendConfig,
  getVapidConfig,
  isVapidConfigured,
  getExpoAccessToken,
  isBetterNotifyConfigured,
  NotificationRoutes,
} from "./providers/push";

// Push Provider Types
export type {
  PushProvider,
  PushProviderConfig,
  PushProviderType,
  SubscriberInfo,
  PushCredentials,
  SendPushParams,
  SendPushResult,
  SubscriberData,
  ResendConfig,
  VapidConfig,
  NotificationRoute,
} from "./providers/push";

// Re-export types from database
export type {
  Notification,
  NotificationType,
  NotificationPreferences,
  NotificationTarget,
  NotificationDelivery,
  DeliveryChannel,
  DeliveryStatus,
} from "@app/database";

// Delivery-layer helpers for resolving push targets
export { getExpoPushTokens, invalidateExpoPushToken, getWebPushSubscriptions } from "./db/targets";
