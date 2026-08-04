/**
 * Shared admin auth middleware chains.
 *
 * Each admin route domain composes the base admin auth with a role requirement.
 * Defined once here so domain route files import the chain they need instead of
 * re-declaring `adminAuthMiddleware.concat(requireX)` in every file.
 */
import {
  adminAuthMiddleware,
  requireReadOnly,
  requireSupportRW,
  requireSuperAdmin,
} from "../../middleware";

/** Any admin role (read_only and up). */
export const readOnlyAuth = adminAuthMiddleware.concat(requireReadOnly);

/** Support read-write and up. */
export const supportRWAuth = adminAuthMiddleware.concat(requireSupportRW);

/** Super admin only. */
export const superAdminAuth = adminAuthMiddleware.concat(requireSuperAdmin);
