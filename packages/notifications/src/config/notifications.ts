/**
 * Notification Configuration
 *
 * Provider-agnostic configuration helpers for the notification system.
 *
 * Stack:
 * - better-notify: delivery layer (Expo push, VAPID web push, Resend email)
 * - In-app feed: self-hosted (DB inbox + SSE stream)
 */

/**
 * Notification type identifiers used across the delivery layer.
 *
 * These map to the better-notify catalog routes and the in-app inbox types.
 * They are kept as a plain map so callers can reference stable string keys.
 */
export const NotificationRoutes = {
  // Generic delivery
  PUSH_NOTIFICATION: "push-notification",
  PUSH_NOTIFICATION_BATCHED: "push-notification-batched",

  // In-app only
  IN_APP_NOTIFICATION: "in-app-notification",

  // Social & membership
  INVITE_RECEIVED: "invite-received",
  MEMBER_JOINED: "member-joined",

  // Engagement
  REMINDER: "reminder",
} as const;

export type NotificationRoute = (typeof NotificationRoutes)[keyof typeof NotificationRoutes];

/**
 * Topic key generator for multi-tenant fan-out.
 *
 * A "topic" is a tenant. Since better-notify has no hosted topic store, the
 * provider resolves tenant members from the database and fans out per user.
 *
 * @param tenantId - The tenant's unique ID
 * @returns Topic key string
 */
export function getTenantTopicKey(tenantId: string): string {
  return `tenant_${tenantId}`;
}

/**
 * Resolve the tenant ID embedded in a topic key produced by getTenantTopicKey.
 *
 * @param topicKey - A topic key such as `tenant_<id>`
 * @returns The tenant ID, or the original string if it lacks the prefix
 */
export function getTenantIdFromTopicKey(topicKey: string): string {
  return topicKey.startsWith("tenant_") ? topicKey.slice("tenant_".length) : topicKey;
}

/**
 * Subscriber data derived from a user object.
 *
 * Used to enrich delivery payloads (e.g. email "to" name) without a hosted
 * subscriber store. Persistence of tokens/subscriptions lives in the DB.
 */
export interface SubscriberData {
  subscriberId: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  locale?: string;
  avatar?: string;
  data?: Record<string, unknown>;
}

/**
 * Create subscriber data from a user object.
 *
 * @param user - User object with at least an id
 * @returns Subscriber data
 */
export function createSubscriberData(user: {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
  locale?: string | null;
}): SubscriberData {
  const nameParts = user.name?.split(" ") || [];
  const firstName = nameParts[0] || undefined;
  const lastName = nameParts.slice(1).join(" ") || undefined;

  return {
    subscriberId: user.id,
    email: user.email || undefined,
    firstName,
    lastName,
    avatar: user.image || undefined,
    locale: user.locale || undefined,
  };
}

// =============================================================================
// Delivery-layer environment configuration
// =============================================================================

function readEnv(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env?.[name]) {
    return process.env[name];
  }
  return undefined;
}

/**
 * Resend email transport configuration (server-side).
 */
export interface ResendConfig {
  apiKey?: string;
  from: { name: string; email: string };
}

/**
 * Read the Resend configuration from the environment.
 *
 * Uses RESEND_API_KEY for the transport and NOTIFICATION_FROM_EMAIL /
 * NOTIFICATION_FROM_NAME for the default sender. Transactional auth emails
 * stay in @app/mailer; this is only for notification emails.
 */
export function getResendConfig(): ResendConfig {
  return {
    apiKey: readEnv("RESEND_API_KEY"),
    from: {
      name: readEnv("NOTIFICATION_FROM_NAME") || "Notifications",
      email: readEnv("NOTIFICATION_FROM_EMAIL") || "notifications@example.com",
    },
  };
}

/**
 * VAPID web push configuration (server-side).
 */
export interface VapidConfig {
  publicKey?: string;
  privateKey?: string;
  subject: string;
}

/**
 * Read the VAPID web push configuration from the environment.
 *
 * Keys are optional. When unset, the web push transport is skipped
 * (fail-open) rather than throwing.
 */
export function getVapidConfig(): VapidConfig {
  return {
    publicKey: readEnv("VAPID_PUBLIC_KEY"),
    privateKey: readEnv("VAPID_PRIVATE_KEY"),
    subject: readEnv("VAPID_SUBJECT") || "mailto:notifications@example.com",
  };
}

/**
 * Whether VAPID web push is configured (both keys present).
 */
export function isVapidConfigured(): boolean {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
}

/**
 * Optional Expo access token for push receipts / higher rate limits.
 */
export function getExpoAccessToken(): string | undefined {
  return readEnv("EXPO_ACCESS_TOKEN");
}

/**
 * Whether the better-notify delivery layer has anything to deliver through.
 * Push (Expo) always works with stored tokens, so this is generally true.
 */
export function isBetterNotifyConfigured(): boolean {
  return true;
}
