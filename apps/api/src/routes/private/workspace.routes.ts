/**
 * Workspace Routes
 *
 * Tenant creation/invites and invite acceptance endpoints.
 */

// Actions
import { TenantService } from "../../services/tenants.service";
import { InviteService } from "../../services/invites.service";

// Middleware
import { authMiddleware, tenantMiddleware, createRBACMiddleware } from "../../middleware";

import { os } from "../_implementer";

// =============================================================================
// Workspace Domain - Tenants Routes
// =============================================================================

const tenantsCreate = os.private.workspace.tenants.create
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TenantService.create(input, context);
  });

const tenantsSendInvites = os.private.workspace.tenants.sendInvites
  .use(authMiddleware)
  .use(tenantMiddleware)
  .use(createRBACMiddleware("invite", "create"))
  .handler(async ({ input, context }) => {
    return TenantService.sendInvites(input, context);
  });

// =============================================================================
// Workspace Domain - Invites Routes
// =============================================================================

const invitesGetDetails = os.private.workspace.invites.getDetails.handler(async ({ input }) => {
  return InviteService.getDetails(input);
});

const invitesAccept = os.private.workspace.invites.accept
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return InviteService.accept(input, context);
  });

export const workspaceRoutes = {
  tenants: {
    create: tenantsCreate,
    sendInvites: tenantsSendInvites,
  },
  invites: {
    getDetails: invitesGetDetails,
    accept: invitesAccept,
  },
};
