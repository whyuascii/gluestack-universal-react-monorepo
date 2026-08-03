/**
 * better-notify Push Provider
 *
 * Implements the PushProvider interface using the better-notify delivery layer:
 * - Mobile push  -> custom Expo transport (expo-server-sdk)
 * - Web push     -> better-notify built-in VAPID transport
 * - Notification emails -> better-notify built-in Resend transport
 *
 * Recipients come from the app's own database (db/targets.ts), NOT from a hosted
 * subscriber store. The in-app feed is self-hosted (db/inbox.ts + SSE), so
 * sendInApp writes to the DB and never calls an external service.
 *
 * All @betternotify/* packages are ESM-only and are loaded via dynamic import()
 * inside the catalog builder so the CJS/SWC build of this package keeps working.
 */

import {
  createBetterNotifyClient,
  type BetterNotifyClient,
  type PushPayload,
} from "../../betternotify/catalog";
import { createExpoTransport } from "../../betternotify/transports/expo";
import {
  getResendConfig,
  getVapidConfig,
  getExpoAccessToken,
  getTenantIdFromTopicKey,
} from "../../config/notifications";
import { createInboxEntry } from "../../db/inbox";
import {
  getExpoPushTokens,
  invalidateExpoPushToken,
  getWebPushSubscriptions,
} from "../../db/targets";
import type {
  PushProvider,
  PushProviderConfig,
  SubscriberInfo,
  PushCredentials,
  SendPushParams,
  SendPushResult,
} from "./types";

const isDev = process.env.NODE_ENV !== "production";

function log(message: string, meta?: Record<string, unknown>): void {
  if (isDev) {
    // eslint-disable-next-line no-console
    console.log(`[BetterNotifyPushProvider] ${message}`, meta ?? "");
  }
}

export class BetterNotifyPushProvider implements PushProvider {
  readonly name = "betternotify";
  private client: BetterNotifyClient | null = null;
  private initialized = false;

  async initialize(_config: PushProviderConfig): Promise<void> {
    if (this.initialized) {
      return;
    }

    const expoTransport = createExpoTransport({
      accessToken: getExpoAccessToken(),
      logger: log,
    });

    this.client = await createBetterNotifyClient({
      resend: getResendConfig(),
      vapid: getVapidConfig(),
      expoTransport,
      logger: log,
    });

    this.initialized = true;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  private ensureClient(): BetterNotifyClient {
    if (!this.client) {
      throw new Error("[BetterNotifyPushProvider] Not initialized. Call initialize() first.");
    }
    return this.client;
  }

  // =========================================================================
  // Subscriber Management
  //
  // better-notify has no hosted subscriber store: recipients are resolved from
  // our own database (db/targets.ts). These methods are therefore safe no-ops;
  // token/subscription persistence happens through setCredentials + the API
  // routes that write notification_targets.
  // =========================================================================

  async identifySubscriber(_info: SubscriberInfo): Promise<void> {
    // No-op: no external subscriber store. Identity lives in the app DB.
  }

  async deleteSubscriber(_userId: string): Promise<void> {
    // No-op: notification_targets rows cascade with the user record.
  }

  async updateSubscriber(_userId: string, _info: Partial<SubscriberInfo>): Promise<void> {
    // No-op: no external subscriber profile to update.
  }

  // =========================================================================
  // Device/Credential Management
  //
  // Persisting the Expo token / web push subscription is handled by the API
  // routes that call upsertNotificationTarget. There is no external service to
  // register credentials with, so these are no-ops here.
  // =========================================================================

  async setCredentials(_userId: string, _credentials: PushCredentials): Promise<void> {
    // No-op: credential persistence is done in the DB via the notifications routes.
  }

  async removeCredentials(_userId: string, _platform: PushCredentials["platform"]): Promise<void> {
    // No-op: credential removal is done in the DB via the notifications routes.
  }

  // =========================================================================
  // In-App Notification Delivery
  //
  // Self-hosted: write to the DB inbox. The API's SSE stream + Bell/Inbox UI
  // deliver it live. No external service call.
  // =========================================================================

  async sendInApp(params: SendPushParams): Promise<SendPushResult> {
    try {
      const tenantId = (params.data?.tenantId as string | undefined) ?? undefined;
      const type = (params.type as string | undefined) ?? "announcement";

      // The inbox requires a tenantId. When absent (personal context), we cannot
      // write a tenant-scoped inbox row; report success without persisting so the
      // higher-level notify() flow (which already created the inbox entry) is
      // unaffected.
      if (!tenantId) {
        log("sendInApp without tenantId - skipping inbox write", { title: params.title });
        return { messageId: null, success: true };
      }

      const entry = await createInboxEntry({
        tenantId,
        recipientUserId: params.userId,
        type: type as never,
        title: params.title,
        body: params.body,
        deepLink: params.deepLink,
        data: params.data,
      });

      return { messageId: entry.id, success: true };
    } catch (error) {
      log("sendInApp failed", { error: String(error) });
      return {
        messageId: null,
        success: false,
        error: error instanceof Error ? error.message : "Failed to write in-app notification",
      };
    }
  }

  // =========================================================================
  // Push Delivery
  // =========================================================================

  async sendPush(params: SendPushParams): Promise<SendPushResult> {
    const client = this.ensureClient();

    const payload: PushPayload = {
      title: params.title,
      body: params.body,
      deepLink: params.deepLink,
      type: params.type,
      badge: params.badge,
      sound: params.sound,
      imageUrl: params.imageUrl,
      data: {
        ...(params.data ?? {}),
        ...(params.deepLink ? { deepLink: params.deepLink } : {}),
        ...(params.type ? { type: params.type } : {}),
      },
    };

    try {
      // Resolve Expo tokens for the recipient.
      const expoTokens = await getExpoPushTokens(params.userId);

      // Resolve stored web push (VAPID) subscriptions for the recipient.
      // When none are stored, the web push call is a no-op inside the client.
      const webPushSubscriptions = await this.resolveWebPushSubscriptions(params.userId);

      const [pushResult, webResult] = await Promise.all([
        client.sendExpoPush(expoTokens, payload),
        client.sendWebPush(webPushSubscriptions, payload),
      ]);

      // Mark any Expo tokens the transport rejected as invalid.
      for (const token of pushResult.invalidTargets) {
        await invalidateExpoPushToken(params.userId, token);
      }

      const success = pushResult.ok && webResult.ok;
      const messageId = pushResult.messageId ?? webResult.messageId ?? null;

      if (!success) {
        return {
          messageId,
          success: false,
          error: pushResult.error || webResult.error || "Push delivery failed",
        };
      }

      return { messageId, success: true };
    } catch (error) {
      log("sendPush failed", { error: String(error) });
      return {
        messageId: null,
        success: false,
        error: error instanceof Error ? error.message : "Failed to send push",
      };
    }
  }

  async sendBatchedPush(userId: string, notifications: SendPushParams[]): Promise<SendPushResult> {
    if (notifications.length === 0) {
      return { messageId: null, success: true };
    }

    const count = notifications.length;
    const first = notifications[0]!;

    // Collapse the batch into a single push summary.
    const summary: SendPushParams = {
      userId,
      title: count === 1 ? first.title : `You have ${count} new notifications`,
      body: count === 1 ? first.body : `${first.title} and ${count - 1} more`,
      type: first.type,
      deepLink: first.deepLink,
      data: {
        ...(first.data ?? {}),
        batched: true,
        count,
      },
    };

    return this.sendPush(summary);
  }

  // =========================================================================
  // Topic/Group Management (Multi-tenant)
  //
  // A "topic" is a tenant. better-notify has no hosted topic store, so we
  // resolve tenant member userIds from the DB and fan out per user.
  // =========================================================================

  async addToTopic(_topicKey: string, _userIds: string[]): Promise<void> {
    // No-op: topic membership IS tenant membership, already in the DB.
  }

  async removeFromTopic(_topicKey: string, _userIds: string[]): Promise<void> {
    // No-op: topic membership IS tenant membership, already in the DB.
  }

  async sendToTopic(
    topicKey: string,
    params: Omit<SendPushParams, "userId">
  ): Promise<SendPushResult> {
    try {
      const tenantId = getTenantIdFromTopicKey(topicKey);
      const userIds = await this.resolveTenantMemberIds(tenantId);

      if (userIds.length === 0) {
        return { messageId: null, success: true };
      }

      const results = await Promise.all(
        userIds.map((userId) => this.sendPush({ ...params, userId }))
      );

      const success = results.every((r) => r.success);
      return {
        messageId: null,
        success,
        error: success ? undefined : "One or more topic recipients failed",
      };
    } catch (error) {
      log("sendToTopic failed", { error: String(error) });
      return {
        messageId: null,
        success: false,
        error: error instanceof Error ? error.message : "Failed to send topic notification",
      };
    }
  }

  async createTopic(_topicKey: string, _name?: string): Promise<void> {
    // No-op: topics are derived from tenants; nothing to create externally.
  }

  async deleteTopic(_topicKey: string): Promise<void> {
    // No-op: topics are derived from tenants; nothing to delete externally.
  }

  // =========================================================================
  // Preferences
  //
  // Preferences live entirely in our DB (db/preferences.ts) and are consulted by
  // notify(). There is nothing to sync to the delivery layer.
  // =========================================================================

  async syncPreferences(
    _userId: string,
    _preferences: { pushEnabled?: boolean; channels?: Record<string, boolean> }
  ): Promise<void> {
    // No-op: preferences are the source of truth in our own database.
  }

  // =========================================================================
  // Internal helpers
  // =========================================================================

  /**
   * Resolve web push (VAPID) subscriptions for a user from the
   * notification_targets table. Returns an empty list when none are stored,
   * in which case web push is a safe no-op.
   */
  private async resolveWebPushSubscriptions(
    userId: string
  ): Promise<Array<{ endpoint: string; keys?: { p256dh?: string; auth?: string } }>> {
    return getWebPushSubscriptions(userId);
  }

  /**
   * Resolve all member userIds for a tenant from the DB.
   */
  private async resolveTenantMemberIds(tenantId: string): Promise<string[]> {
    const { db, tenantMembers } = await import("@app/database");
    const { eq } = await import("drizzle-orm");

    const rows = await db
      .select({ userId: tenantMembers.userId })
      .from(tenantMembers)
      .where(eq(tenantMembers.tenantId, tenantId));

    return rows.map((r) => r.userId);
  }
}
