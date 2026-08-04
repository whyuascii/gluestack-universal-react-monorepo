/**
 * Admin Identity Routes (super_admin only for write, read_only+ for read)
 */
import * as adminIdentity from "../../services/admin-identity.service";
import { readOnlyAuth, superAdminAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// super_admin only

// =============================================================================
// Identity Routes (super_admin only for write, read_only+ for read)
// =============================================================================

const identityListAdminUsers = os.admin.identity.listAdminUsers
  .use(superAdminAuth)
  .handler(async ({ input }) => {
    return adminIdentity.listAdminUsers(input.page, input.limit);
  });

const identityGetAdminUser = os.admin.identity.getAdminUser
  .use(superAdminAuth)
  .handler(async ({ input }) => {
    return adminIdentity.getAdminUser(input.adminUserId);
  });

const identityCreateAdminUser = os.admin.identity.createAdminUser
  .use(superAdminAuth)
  .handler(async ({ input, context }) => {
    return adminIdentity.createAdminUser(input, context.adminUser.id);
  });

const identityUpdateAdminUserRoles = os.admin.identity.updateAdminUserRoles
  .use(superAdminAuth)
  .handler(async ({ input, context }) => {
    return adminIdentity.updateAdminUserRoles(
      input.adminUserId,
      input.roles,
      input.reason,
      context.adminUser.id
    );
  });

const identityUpdateAdminUserStatus = os.admin.identity.updateAdminUserStatus
  .use(superAdminAuth)
  .handler(async ({ input, context }) => {
    return adminIdentity.updateAdminUserStatus(
      input.adminUserId,
      input.status,
      input.reason,
      context.adminUser.id
    );
  });

const identityListRoles = os.admin.identity.listRoles.use(superAdminAuth).handler(async () => {
  return adminIdentity.listAdminRoles();
});

const identityMe = os.admin.identity.me.use(readOnlyAuth).handler(async ({ context }) => {
  // Return admin user info from context (populated by adminAuthMiddleware)
  return {
    id: context.adminUser.id,
    email: context.adminUser.email,
    name: context.adminUser.name,
    adminRole: context.adminUser.adminRole,
  };
});

const identityResendInvite = os.admin.identity.resendInvite
  .use(superAdminAuth)
  .handler(async ({ input, context }) => {
    await adminIdentity.resendAdminInvite(input.adminUserId, context.adminUser.id);
    return { success: true };
  });

export const identityRoutes = {
  listAdminUsers: identityListAdminUsers,
  getAdminUser: identityGetAdminUser,
  createAdminUser: identityCreateAdminUser,
  updateAdminUserRoles: identityUpdateAdminUserRoles,
  updateAdminUserStatus: identityUpdateAdminUserStatus,
  listRoles: identityListRoles,
  me: identityMe,
  resendInvite: identityResendInvite,
};
