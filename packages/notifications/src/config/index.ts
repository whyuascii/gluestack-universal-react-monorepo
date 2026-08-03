/**
 * Notification Configuration Module
 *
 * Stack:
 * - better-notify: delivery layer (Expo push, VAPID web push, Resend email)
 * - Self-hosted in-app feed: DB inbox + SSE stream
 * - @app/mailer: transactional auth emails (separate package)
 */

export {
  NotificationRoutes,
  getTenantTopicKey,
  getTenantIdFromTopicKey,
  createSubscriberData,
  getResendConfig,
  getVapidConfig,
  isVapidConfigured,
  getExpoAccessToken,
  isBetterNotifyConfigured,
} from "./notifications";
export type { NotificationRoute, SubscriberData, ResendConfig, VapidConfig } from "./notifications";
