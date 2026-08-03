/**
 * Admin Routes
 *
 * Admin-only endpoints for platform management.
 * Requires admin auth + role-based access.
 * Each domain file handles its own middleware chains.
 */

import { metricsRoutes } from "./metrics.routes";
import { identityRoutes } from "./identity.routes";
import { tenantsRoutes } from "./tenants.routes";
import { usersRoutes } from "./users.routes";
import { flagsRoutes } from "./flags.routes";
import { impersonationRoutes } from "./impersonation.routes";
import { debugRoutes } from "./debug.routes";
import { auditRoutes } from "./audit.routes";

// =============================================================================
// Export Combined Admin Routes
// =============================================================================

export const adminRoutes = {
  // No auth routes needed - using Better Auth
  metrics: metricsRoutes,
  identity: identityRoutes,
  tenants: tenantsRoutes,
  users: usersRoutes,
  flags: flagsRoutes,
  impersonation: impersonationRoutes,
  debug: debugRoutes,
  audit: auditRoutes,
};
