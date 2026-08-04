/**
 * better-notify Catalog
 *
 * Defines the notification channels (email, webpush) and the typed routes for the
 * notifications the app sends through better-notify. Routes accept PRE-TRANSLATED
 * title/body strings so i18n stays out of the delivery layer (Stage 2 wires
 * translation).
 *
 * better-notify is ESM-only. Everything here is loaded via a dynamic import from
 * the provider so the CJS/SWC build of this package keeps working. This module
 * therefore exports a single async factory that builds the client on demand.
 *
 * Route surface derived from the app's notification types:
 * - notificationEmail            -> Resend email transport
 * - webPushAlert                 -> VAPID web push transport (optional)
 * Expo mobile push is NOT a better-notify channel (no built-in Expo transport),
 * so it is delivered through the custom Expo transport passed in by the provider.
 */

import { z } from "zod";
import { NotificationRoutes } from "../config/notifications";

/**
 * Shape of the payload every push/webpush route renders from.
 * Titles and bodies are already localized by the caller.
 */
export interface PushPayload {
  title: string;
  body: string;
  deepLink?: string;
  type?: string;
  badge?: number;
  sound?: string;
  imageUrl?: string;
  data?: Record<string, unknown>;
}

/**
 * Shape of the payload every notification email renders from.
 */
export interface EmailPayload {
  title: string;
  body: string;
  actionUrl?: string;
  actionLabel?: string;
}

export interface WebPushSubscriptionInput {
  endpoint: string;
  keys?: { p256dh?: string; auth?: string };
  expirationTime?: number | null;
}

export interface BetterNotifyResult {
  ok: boolean;
  messageId: string | null;
  /** Tokens/endpoints the transport reported as invalid (e.g. DeviceNotRegistered). */
  invalidTargets: string[];
  error?: string;
}

/**
 * Lazily-built better-notify client and its handles.
 */
export interface BetterNotifyClient {
  /** Send a push payload to Expo push tokens (via the custom transport). */
  sendExpoPush: (tokens: string[], payload: PushPayload) => Promise<BetterNotifyResult>;
  /** Send a push payload to VAPID web push subscriptions. */
  sendWebPush: (
    subscriptions: WebPushSubscriptionInput[],
    payload: PushPayload
  ) => Promise<BetterNotifyResult>;
  /** Send a notification email. */
  sendEmail: (to: string, payload: EmailPayload) => Promise<BetterNotifyResult>;
  /** Whether the VAPID web push transport is available. */
  webPushEnabled: boolean;
}

// --- Zod input schemas (better-notify requires Standard Schema validators) ---

const emailInputSchema = z.object({
  title: z.string(),
  body: z.string(),
  actionUrl: z.string().optional(),
  actionLabel: z.string().optional(),
});

const pushInputSchema = z.object({
  title: z.string(),
  body: z.string(),
  deepLink: z.string().optional(),
  type: z.string().optional(),
  badge: z.number().optional(),
  sound: z.string().optional(),
  imageUrl: z.string().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Build the plain-text + HTML email body. Kept intentionally simple and
 * i18n-friendly: all user-facing strings arrive pre-translated in the payload.
 */
function renderEmail(input: EmailPayload): { text: string; html: string } {
  const action =
    input.actionUrl && input.actionLabel
      ? `\n\n${input.actionLabel}: ${input.actionUrl}`
      : input.actionUrl
        ? `\n\n${input.actionUrl}`
        : "";
  const text = `${input.body}${action}`;
  const htmlAction =
    input.actionUrl && input.actionLabel
      ? `<p><a href="${input.actionUrl}">${input.actionLabel}</a></p>`
      : input.actionUrl
        ? `<p><a href="${input.actionUrl}">${input.actionUrl}</a></p>`
        : "";
  const html = `<h1>${input.title}</h1><p>${input.body}</p>${htmlAction}`;
  return { text, html };
}

// --- Minimal structural types for the (dynamically imported) better-notify API ---

interface EmailRouteBuilder {
  input: (schema: unknown) => EmailRouteBuilder;
  subject: (fn: (ctx: { input: EmailPayload }) => string) => EmailRouteBuilder;
  template: (opts: {
    render: (ctx: { input: EmailPayload }) => { text: string; html: string };
  }) => unknown;
}

interface WebPushRouteBuilder {
  input: (schema: unknown) => WebPushRouteBuilder;
  title: (fn: (ctx: { input: PushPayload }) => string) => WebPushRouteBuilder;
  body: (fn: (ctx: { input: PushPayload }) => string) => WebPushRouteBuilder;
  data: (fn: (ctx: { input: PushPayload }) => Record<string, unknown>) => WebPushRouteBuilder;
}

interface NotifyRpc {
  email: () => EmailRouteBuilder;
  webpush: () => WebPushRouteBuilder;
  catalog: (routes: Record<string, unknown>) => unknown;
}

interface SendResult {
  messageId?: string;
  data?: { accepted?: string[]; rejected?: string[] };
}

interface NotifyClient {
  notificationEmail: { send: (args: { to: string; input: EmailPayload }) => Promise<SendResult> };
  webPushAlert?: {
    send: (args: { to: WebPushSubscriptionInput[]; input: PushPayload }) => Promise<SendResult>;
  };
  close?: () => Promise<void>;
}

interface ExpoTransportLike {
  send: (
    rendered: { title: string; body: string; data?: Record<string, unknown> },
    ctx: { to: string[]; badge?: number; sound?: string }
  ) => Promise<{
    ok: boolean;
    data?: { transportMessageId?: string; invalidTargets?: string[] };
    error?: Error;
  }>;
}

/**
 * Build the better-notify client. All @betternotify/* packages are ESM-only and
 * imported dynamically so this package's CJS build keeps working.
 *
 * Expo push is delivered by a custom transport (owned by the provider) because
 * better-notify ships no Expo transport. VAPID + Resend are built-in.
 */
export async function createBetterNotifyClient(options: {
  resend: { apiKey?: string; from: { name: string; email: string } };
  vapid: { publicKey?: string; privateKey?: string; subject: string };
  /** Custom Expo transport (satisfies our ExpoTransport shape). */
  expoTransport: unknown;
  logger?: (message: string, meta?: Record<string, unknown>) => void;
}): Promise<BetterNotifyClient> {
  const log = options.logger ?? (() => {});

  const [core, emailMod, resendMod] = await Promise.all([
    import("@betternotify/core"),
    import("@betternotify/email"),
    import("@betternotify/resend"),
  ]);

  const createNotify = (core as unknown as { createNotify: (args: unknown) => NotifyRpc })
    .createNotify;
  const createClient = (core as unknown as { createClient: (args: unknown) => NotifyClient })
    .createClient;
  const emailChannel = (emailMod as unknown as { emailChannel: (config: unknown) => unknown })
    .emailChannel;
  const resendTransport = (
    resendMod as unknown as { resendTransport: (config: unknown) => unknown }
  ).resendTransport;

  // --- Web push (VAPID) is optional; skip transport + channel when keys unset ---
  const webPushEnabled = Boolean(options.vapid.publicKey && options.vapid.privateKey);
  let webPushChannelInstance: unknown;
  let vapidTransportInstance: unknown;
  if (webPushEnabled) {
    const [webpushMod, webpushTransportsMod] = await Promise.all([
      import("@betternotify/webpush"),
      import("@betternotify/webpush/transports"),
    ]);
    webPushChannelInstance = (
      webpushMod as unknown as { webPushChannel: (config?: unknown) => unknown }
    ).webPushChannel();
    vapidTransportInstance = (
      webpushTransportsMod as unknown as { vapidTransport: (config: unknown) => unknown }
    ).vapidTransport({
      publicKey: options.vapid.publicKey,
      privateKey: options.vapid.privateKey,
      subject: options.vapid.subject,
    });
  }

  // --- Channels ---
  const email = (emailChannel as (config: unknown) => unknown)({
    defaults: { from: options.resend.from },
  });

  const channels: Record<string, unknown> = { email };
  if (webPushEnabled && webPushChannelInstance) {
    channels.webpush = webPushChannelInstance;
  }

  const rpc = createNotify({ channels });

  // Email route: notification email (Resend).
  const emailRoute = rpc
    .email()
    .input(emailInputSchema)
    .subject(({ input }) => input.title)
    .template({ render: ({ input }) => renderEmail(input) });

  const catalogRoutes: Record<string, unknown> = { notificationEmail: emailRoute };

  // Web push route (VAPID), only when enabled.
  if (webPushEnabled) {
    const webPushRoute = rpc
      .webpush()
      .input(pushInputSchema)
      .title(({ input }) => input.title)
      .body(({ input }) => input.body)
      .data(({ input }) => input.data ?? {});
    catalogRoutes.webPushAlert = webPushRoute;
  }

  const catalog = rpc.catalog(catalogRoutes);

  const transportsByChannel: Record<string, unknown> = {
    email: (resendTransport as (config: unknown) => unknown)({ apiKey: options.resend.apiKey }),
  };
  if (webPushEnabled && vapidTransportInstance) {
    transportsByChannel.webpush = vapidTransportInstance;
  }

  const client = createClient({ catalog, transportsByChannel });

  const expo = options.expoTransport as ExpoTransportLike | null;

  return {
    webPushEnabled,

    async sendExpoPush(tokens, payload): Promise<BetterNotifyResult> {
      if (!expo || tokens.length === 0) {
        return { ok: true, messageId: null, invalidTargets: [] };
      }
      try {
        const result = await expo.send(
          {
            title: payload.title,
            body: payload.body,
            data: {
              ...(payload.data ?? {}),
              ...(payload.deepLink ? { deepLink: payload.deepLink } : {}),
              ...(payload.type ? { type: payload.type } : {}),
            },
          },
          { to: tokens, badge: payload.badge, sound: payload.sound }
        );
        if (result.ok) {
          return {
            ok: true,
            messageId: result.data?.transportMessageId ?? null,
            invalidTargets: result.data?.invalidTargets ?? [],
          };
        }
        return {
          ok: false,
          messageId: null,
          invalidTargets: result.data?.invalidTargets ?? [],
          error: result.error?.message,
        };
      } catch (error) {
        log("expo push failed", { error: String(error) });
        return { ok: false, messageId: null, invalidTargets: [], error: String(error) };
      }
    },

    async sendWebPush(subscriptions, payload): Promise<BetterNotifyResult> {
      if (!webPushEnabled || !client.webPushAlert || subscriptions.length === 0) {
        return { ok: true, messageId: null, invalidTargets: [] };
      }
      try {
        const res = await client.webPushAlert.send({ to: subscriptions, input: payload });
        return { ok: true, messageId: res?.messageId ?? null, invalidTargets: [] };
      } catch (error) {
        log("web push failed", { error: String(error) });
        return { ok: false, messageId: null, invalidTargets: [], error: String(error) };
      }
    },

    async sendEmail(to, payload): Promise<BetterNotifyResult> {
      try {
        const res = await client.notificationEmail.send({ to, input: payload });
        return { ok: true, messageId: res?.messageId ?? null, invalidTargets: [] };
      } catch (error) {
        log("notification email failed", { error: String(error) });
        return { ok: false, messageId: null, invalidTargets: [], error: String(error) };
      }
    },
  };
}

/** Re-export the route id map for callers. */
export { NotificationRoutes };
