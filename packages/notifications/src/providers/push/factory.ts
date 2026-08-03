/**
 * Push Provider Factory
 *
 * Creates and manages the singleton push provider instance.
 * Uses NOTIFICATION_PROVIDER to determine which provider to use.
 */

import { NoOpPushProvider } from "./noop";
import type { PushProvider, PushProviderConfig, PushProviderType } from "./types";

/**
 * Singleton provider instance
 */
let currentProvider: PushProvider | null = null;

/**
 * Get the notification provider type from environment
 */
export function getProviderType(): PushProviderType {
  const envProvider = process.env.NOTIFICATION_PROVIDER;

  if (envProvider && ["betternotify", "none"].includes(envProvider)) {
    return envProvider as PushProviderType;
  }

  // Default: better-notify. Expo push works with stored tokens alone; Resend and
  // VAPID transports fail open when their env vars are unset.
  return "betternotify";
}

/**
 * Create a push provider instance based on type
 */
async function createProvider(type: PushProviderType): Promise<PushProvider> {
  switch (type) {
    case "betternotify": {
      // Dynamic import to avoid loading the delivery layer when not needed
      const { BetterNotifyPushProvider } = await import("./betternotify");
      return new BetterNotifyPushProvider();
    }
    case "none":
    default:
      return new NoOpPushProvider();
  }
}

/**
 * Get provider configuration based on type
 */
function getProviderConfig(type: PushProviderType): PushProviderConfig {
  switch (type) {
    case "betternotify":
      return {
        // The delivery layer reads its own env (RESEND_API_KEY, VAPID_*, EXPO_*)
        // inside the provider; no single API key is required here.
        apiKey: "",
        appId: "",
        environment: process.env.NODE_ENV === "production" ? "production" : "development",
      };
    case "none":
    default:
      return {
        apiKey: "",
        appId: "",
        environment: "development",
      };
  }
}

/**
 * Initialize the push provider
 *
 * Should be called once at server startup.
 * Uses environment variable NOTIFICATION_PROVIDER to determine provider.
 *
 * @example
 * // In apps/api/src/index.ts
 * import { initializePushProvider } from "@app/notifications/server";
 * await initializePushProvider();
 */
export async function initializePushProvider(
  overrideType?: PushProviderType
): Promise<PushProvider> {
  const type = overrideType || getProviderType();
  const config = getProviderConfig(type);

  const provider = await createProvider(type);
  await provider.initialize(config);

  currentProvider = provider;

  return provider;
}

/**
 * Get the current push provider instance
 *
 * Returns NoOpPushProvider if not initialized to avoid crashes.
 * Always call initializePushProvider() at app startup.
 *
 * @example
 * const provider = getPushProvider();
 * await provider.sendPush({ userId, title, body });
 */
export function getPushProvider(): PushProvider {
  if (!currentProvider) {
    // Not initialized - use NoOp provider silently
    currentProvider = new NoOpPushProvider();
  }
  return currentProvider;
}

/**
 * Check if push provider is initialized
 */
export function isPushProviderInitialized(): boolean {
  return currentProvider?.isInitialized() ?? false;
}

/**
 * Reset the provider (for testing)
 */
export function resetPushProvider(): void {
  currentProvider = null;
}

/**
 * Re-export types for convenience
 */
export type {
  PushProvider,
  PushProviderConfig,
  PushProviderType,
  SubscriberInfo,
  PushCredentials,
  SendPushParams,
  SendPushResult,
} from "./types";
