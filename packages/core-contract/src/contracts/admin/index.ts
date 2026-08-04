/**
 * Admin Contracts
 *
 * Admin-only endpoints for platform management.
 * Requires auth + admin role middleware.
 */

// Metrics
import {
  auditContract,
  AuditLogEntrySchema,
  type AuditLogEntry,
  type AuditContract,
} from "./audit";
import {
  debugContract,
  WebhookEventSchema,
  WebhookEventDetailSchema,
  ServiceStatusSchema,
  QueueStatusSchema,
  SystemStatusSchema,
  type WebhookEvent,
  type WebhookEventDetail,
  type SystemStatus,
  type DebugContract,
} from "./debug";
import {
  flagsContract,
  AdminFlagSchema,
  type AdminFlagResponse,
  type FlagsContract,
} from "./flags";
import {
  identityContract,
  AdminUserSchema,
  AdminRoleSchema,
  AdminMeSchema,
  type AdminUserResponse,
  type AdminRoleResponse,
  type AdminMeResponse,
  type IdentityContract,
} from "./identity";
import {
  impersonationContract,
  ImpersonationSessionSchema,
  type ImpersonationSession,
  type ImpersonationContract,
} from "./impersonation";
import {
  metricsContract,
  MetricsOverviewSchema,
  FeatureUsageSchema,
  EngagementMetricsSchema,
  RevenueMetricsSchema,
  RetentionWeekSchema,
  CohortDataSchema,
  type MetricsOverview,
  type FeatureUsage,
  type EngagementMetrics,
  type RevenueMetrics,
  type RetentionWeek,
  type CohortData,
  type MetricsContract,
} from "./metrics";

// Identity

// Tenants
import {
  tenantsContract,
  AdminTenantSchema,
  AdminTenantMemberSchema,
  AdminTenantNoteSchema,
  AdminTenantActivitySchema,
  AdminTenantDetailSchema,
  type AdminTenantResponse,
  type AdminTenantDetail,
  type TenantsContract,
} from "./tenants";

// Users
import {
  usersContract,
  AdminCustomerUserSchema,
  AdminUserNoteSchema,
  AdminUserActivitySummarySchema,
  AdminUserActivityEventSchema,
  AdminUserDetailSchema,
  type AdminCustomerUser,
  type AdminUserDetail,
  type UsersContract,
} from "./users";

// Flags

// Impersonation

// Debug

// Audit

// =============================================================================
// Re-exports
// =============================================================================

// Metrics
export {
  metricsContract,
  MetricsOverviewSchema,
  FeatureUsageSchema,
  EngagementMetricsSchema,
  RevenueMetricsSchema,
  RetentionWeekSchema,
  CohortDataSchema,
  type MetricsOverview,
  type FeatureUsage,
  type EngagementMetrics,
  type RevenueMetrics,
  type RetentionWeek,
  type CohortData,
  type MetricsContract,
};

// Identity
export {
  identityContract,
  AdminUserSchema,
  AdminRoleSchema,
  AdminMeSchema,
  type AdminUserResponse,
  type AdminRoleResponse,
  type AdminMeResponse,
  type IdentityContract,
};

// Tenants
export {
  tenantsContract,
  AdminTenantSchema,
  AdminTenantMemberSchema,
  AdminTenantNoteSchema,
  AdminTenantActivitySchema,
  AdminTenantDetailSchema,
  type AdminTenantResponse,
  type AdminTenantDetail,
  type TenantsContract,
};

// Users
export {
  usersContract,
  AdminCustomerUserSchema,
  AdminUserNoteSchema,
  AdminUserActivitySummarySchema,
  AdminUserActivityEventSchema,
  AdminUserDetailSchema,
  type AdminCustomerUser,
  type AdminUserDetail,
  type UsersContract,
};

// Flags
export { flagsContract, AdminFlagSchema, type AdminFlagResponse, type FlagsContract };

// Impersonation
export {
  impersonationContract,
  ImpersonationSessionSchema,
  type ImpersonationSession,
  type ImpersonationContract,
};

// Debug
export {
  debugContract,
  WebhookEventSchema,
  WebhookEventDetailSchema,
  ServiceStatusSchema,
  QueueStatusSchema,
  SystemStatusSchema,
  type WebhookEvent,
  type WebhookEventDetail,
  type SystemStatus,
  type DebugContract,
};

// Audit
export { auditContract, AuditLogEntrySchema, type AuditLogEntry, type AuditContract };

// =============================================================================
// Combined Admin Contract
// =============================================================================

export const adminContract = {
  // No auth contract - using Better Auth
  metrics: metricsContract,
  identity: identityContract,
  tenants: tenantsContract,
  users: usersContract,
  flags: flagsContract,
  impersonation: impersonationContract,
  debug: debugContract,
  audit: auditContract,
};

export type AdminContract = typeof adminContract;
