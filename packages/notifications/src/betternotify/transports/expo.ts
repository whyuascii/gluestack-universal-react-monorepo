/**
 * Custom Expo Push Transport
 *
 * better-notify has no built-in Expo transport (only OneSignal + VAPID web push
 * + Resend email), so we implement one here. It satisfies the shape better-notify
 * expects from a transport ({ name, send }) while wrapping `expo-server-sdk`:
 *
 * - new Expo()
 * - chunkPushNotifications()
 * - sendPushNotificationsAsync()
 * - receipt handling: tokens that come back DeviceNotRegistered are surfaced as
 *   `invalidTargets` so the provider can mark them invalid via db/targets.ts.
 *
 * expo-server-sdk is CommonJS, so it is imported dynamically to match the rest
 * of the delivery layer's lazy-import pattern and to keep the bundle lean.
 */

export interface ExpoTransportResult {
  ok: boolean;
  data?: {
    transportMessageId?: string;
    invalidTargets?: string[];
  };
  error?: Error;
}

export interface ExpoTransport {
  readonly name: string;
  send(
    rendered: { title: string; body: string; data?: Record<string, unknown> },
    ctx: { to: string[]; badge?: number; sound?: string }
  ): Promise<ExpoTransportResult>;
}

/**
 * Create the Expo push transport.
 *
 * @param options.accessToken - Optional EXPO_ACCESS_TOKEN for receipts / higher limits.
 * @param options.logger - Optional structured logger (English only).
 */
export function createExpoTransport(options: {
  accessToken?: string;
  logger?: (message: string, meta?: Record<string, unknown>) => void;
}): ExpoTransport {
  const log = options.logger ?? (() => {});

  return {
    name: "expo",
    async send(rendered, ctx): Promise<ExpoTransportResult> {
      const tokens = (ctx.to || []).filter(Boolean);
      if (tokens.length === 0) {
        return { ok: true, data: { invalidTargets: [] } };
      }

      try {
        // expo-server-sdk is CJS; dynamic import keeps this lazy.
        const mod = (await import("expo-server-sdk")) as unknown as {
          Expo?: ExpoCtor;
          default?: { Expo?: ExpoCtor };
        };
        const Expo = mod.Expo ?? mod.default?.Expo;
        if (!Expo) {
          return { ok: false, error: new Error("expo-server-sdk: Expo export not found") };
        }

        const expo = new Expo(options.accessToken ? { accessToken: options.accessToken } : {});

        const invalidTargets: string[] = [];

        // Filter out tokens Expo can statically reject as malformed.
        const validTokens = tokens.filter((token) => {
          if (Expo.isExpoPushToken(token)) return true;
          invalidTargets.push(token);
          return false;
        });

        if (validTokens.length === 0) {
          return { ok: true, data: { invalidTargets } };
        }

        const messages = validTokens.map((to) => ({
          to,
          title: rendered.title,
          body: rendered.body,
          data: rendered.data ?? {},
          ...(ctx.badge !== undefined ? { badge: ctx.badge } : {}),
          ...(ctx.sound ? { sound: ctx.sound } : { sound: "default" as const }),
        }));

        const chunks = expo.chunkPushNotifications(messages);
        const tickets: ExpoPushTicket[] = [];

        for (const chunk of chunks) {
          try {
            const receipts = await expo.sendPushNotificationsAsync(chunk);
            tickets.push(...receipts);
          } catch (error) {
            log("expo chunk send failed", { error: String(error) });
          }
        }

        // Map error tickets back to their tokens to detect unregistered devices.
        tickets.forEach((ticket, index) => {
          if (ticket.status === "error") {
            const token = messages[index]?.to;
            const errorType = ticket.details?.error;
            if (token && errorType === "DeviceNotRegistered") {
              invalidTargets.push(token as string);
            }
            log("expo push ticket error", { error: ticket.message });
          }
        });

        const firstOkTicket = tickets.find((t) => t.status === "ok") as { id?: string } | undefined;

        return {
          ok: true,
          data: {
            transportMessageId: firstOkTicket?.id,
            invalidTargets,
          },
        };
      } catch (error) {
        log("expo transport failed", { error: String(error) });
        return { ok: false, error: error instanceof Error ? error : new Error(String(error)) };
      }
    },
  };
}

// --- Minimal structural types for expo-server-sdk (avoids a type-only dep) ---

interface ExpoCtor {
  new (options: { accessToken?: string }): ExpoInstance;
  isExpoPushToken(token: unknown): boolean;
}

interface ExpoInstance {
  chunkPushNotifications(messages: ExpoPushMessage[]): ExpoPushMessage[][];
  sendPushNotificationsAsync(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]>;
}

interface ExpoPushMessage {
  to: string;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
  badge?: number;
  sound?: "default" | null | string;
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
}
