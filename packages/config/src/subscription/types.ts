/**
 * Subscription entitlement types — single source of truth.
 *
 * These interfaces previously lived in `@app/core-contract`, which created a circular
 * dependency (config → core-contract → config). They belong in `config` (L1 foundation);
 * `core-contract` now builds its zod schemas against these types and re-exports them.
 */

import type { SubscriptionTier } from "../rbac";
import type { SubscriptionProvider, SubscriptionStatus } from "../enums/subscriptions";

/** Feature flags/limits resolved from a tenant's subscription (-1 = unlimited). */
export interface SubscriptionFeatures {
  adsEnabled: boolean;
  exportLimit: number;
  bulkExport: boolean;
  prioritySupport: boolean;
  maxMembers: number;
}

/** The active subscription attached to a tenant, if any. */
export interface ActiveSubscription {
  status: SubscriptionStatus;
  periodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  provider: SubscriptionProvider;
}

/** Full entitlements resolved for a tenant. */
export interface TenantEntitlements {
  tenantId: string;
  tier: SubscriptionTier;
  hasAccess: boolean;
  features: SubscriptionFeatures;
  subscription?: ActiveSubscription;
}
