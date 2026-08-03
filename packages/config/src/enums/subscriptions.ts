/**
 * Subscription enums — single source of truth.
 *
 * The `SubscriptionTier` TYPE is intentionally NOT exported here; it already lives in
 * `rbac/index.ts`. Re-exporting it would create a duplicate-export conflict through the
 * `config` barrel. Import the `subscriptionTiers` array from here and the `SubscriptionTier`
 * type from the package root.
 */

/** Subscription tiers (values only — see note above re: the type). */
export const subscriptionTiers = ["free", "pro", "enterprise"] as const;

/** Subscription lifecycle statuses. American "canceled" spelling to match billing providers. */
export const subscriptionStatuses = [
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
  "paused",
] as const;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

/** Subscription providers wired into the shell (web: polar, mobile: revenuecat). */
export const subscriptionProviders = ["polar", "revenuecat"] as const;
export type SubscriptionProvider = (typeof subscriptionProviders)[number];

/** Analytics consent levels for privacy-aware tracking. */
export const analyticsConsentLevels = ["disabled", "anonymous", "enabled"] as const;
export type AnalyticsConsent = (typeof analyticsConsentLevels)[number];
