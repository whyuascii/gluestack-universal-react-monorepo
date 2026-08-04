/**
 * Multi-tenant push helpers (provider-agnostic)
 *
 * A "topic" is a tenant. These helpers work against any PushProvider. The
 * better-notify provider resolves tenant members from the DB and fans out.
 */

import { getTenantTopicKey } from "../../config/notifications";
import type { PushProvider, SendPushParams, SendPushResult } from "./types";

/**
 * Create a tenant topic. No external store is required for better-notify, so
 * this simply delegates to the provider (a no-op there).
 */
export async function createTenantTopic(
  provider: PushProvider,
  tenantId: string,
  tenantName?: string
): Promise<void> {
  const topicKey = getTenantTopicKey(tenantId);
  await provider.createTopic?.(topicKey, tenantName);
}

/**
 * Add a user to a tenant topic.
 */
export async function addUserToTenant(
  provider: PushProvider,
  tenantId: string,
  userId: string
): Promise<void> {
  const topicKey = getTenantTopicKey(tenantId);
  await provider.addToTopic(topicKey, [userId]);
}

/**
 * Remove a user from a tenant topic.
 */
export async function removeUserFromTenant(
  provider: PushProvider,
  tenantId: string,
  userId: string
): Promise<void> {
  const topicKey = getTenantTopicKey(tenantId);
  await provider.removeFromTopic(topicKey, [userId]);
}

/**
 * Send a notification to all members of a tenant.
 */
export async function notifyTenant(
  provider: PushProvider,
  tenantId: string,
  params: Omit<SendPushParams, "userId">
): Promise<SendPushResult> {
  const topicKey = getTenantTopicKey(tenantId);
  return provider.sendToTopic(topicKey, params);
}
