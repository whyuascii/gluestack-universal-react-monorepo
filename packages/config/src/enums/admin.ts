/**
 * Admin portal enums — single source of truth.
 *
 * These back the internal admin dashboard (roles, impersonation, audit log, user flags).
 */

/** Admin portal roles (internal staff access levels). */
export const adminRoles = ["read_only", "support_rw", "super_admin"] as const;
export type AdminRole = (typeof adminRoles)[number];

/** Admin-managed user account statuses. */
export const adminUserStatuses = ["active", "suspended", "pending"] as const;
export type AdminUserStatus = (typeof adminUserStatuses)[number];

/** Impersonation session scopes. */
export const impersonationScopes = ["read_only", "read_write"] as const;
export type ImpersonationScope = (typeof impersonationScopes)[number];

/** How an impersonation session ended. */
export const impersonationEndReasons = ["manual", "expired", "revoked", "logout"] as const;
export type ImpersonationEndReason = (typeof impersonationEndReasons)[number];

/** Audit-log target entity types. */
export const auditTargetTypes = [
  "user",
  "tenant",
  "subscription",
  "admin_user",
  "webhook_event",
  "system",
] as const;
export type AuditTargetType = (typeof auditTargetTypes)[number];

/** Manual user-flag categories used by support/admin. */
export const userFlagTypes = [
  "at_risk",
  "vip",
  "do_not_contact",
  "under_review",
  "beta_tester",
  "custom",
] as const;
export type UserFlagType = (typeof userFlagTypes)[number];

/** Targets a manual flag can be attached to. */
export const flagTargetTypes = ["user", "tenant"] as const;
export type FlagTargetType = (typeof flagTargetTypes)[number];
