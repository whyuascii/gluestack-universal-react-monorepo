/**
 * Private Routes
 *
 * All authenticated endpoints organized by domain.
 * Each domain file handles its own middleware chains.
 */

import { userRoutes } from "./user.routes";
import { workspaceRoutes } from "./workspace.routes";
import { featuresRoutes } from "./features.routes";
import { notificationsRoutes } from "./notifications.routes";
import { billingRoutes } from "./billing.routes";

// =============================================================================
// Export Combined Private Routes
// =============================================================================

export const privateRoutes = {
  user: userRoutes,
  workspace: workspaceRoutes,
  features: featuresRoutes,
  notifications: notificationsRoutes,
  billing: billingRoutes,
};
