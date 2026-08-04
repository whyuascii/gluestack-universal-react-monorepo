/**
 * Push Provider Module
 *
 * Provider-agnostic interface for push notification services.
 *
 * Stack:
 * - better-notify: delivery layer (Expo push, VAPID web push, Resend email)
 * - Self-hosted in-app feed: DB inbox + SSE stream
 * - @app/mailer: transactional auth emails (separate package)
 *
 * Usage:
 * ```typescript
 * // At app startup
 * import { initializePushProvider } from "@app/notifications/server";
 * await initializePushProvider();
 *
 * // When sending notifications
 * import { getPushProvider } from "@app/notifications/server";
 * const provider = getPushProvider();
 * await provider.sendPush({ userId, title, body });
 * ```
 */

// Types
export type {
  PushProvider,
  PushProviderConfig,
  PushProviderType,
  SubscriberInfo,
  PushCredentials,
  SendPushParams,
  SendPushResult,
} from "./types";

// Factory (main API)
export {
  getProviderType,
  initializePushProvider,
  getPushProvider,
  isPushProviderInitialized,
  resetPushProvider,
} from "./factory";

// Providers (for direct use if needed)
export { NoOpPushProvider } from "./noop";

// Note: BetterNotifyPushProvider is dynamically imported by the factory
// to avoid loading the delivery layer when not in use.
// Use the factory functions instead of importing providers directly.

// Convenience functions for multi-tenant support (provider-agnostic)
export { createTenantTopic, addUserToTenant, removeUserFromTenant, notifyTenant } from "./helpers";

// Re-export notification config utilities
export {
  getTenantTopicKey,
  getTenantIdFromTopicKey,
  createSubscriberData,
  getResendConfig,
  getVapidConfig,
  isVapidConfigured,
  getExpoAccessToken,
  isBetterNotifyConfigured,
  NotificationRoutes,
} from "../../config/notifications";
export type {
  SubscriberData,
  ResendConfig,
  VapidConfig,
  NotificationRoute,
} from "../../config/notifications";
