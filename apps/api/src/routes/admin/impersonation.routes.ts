/**
 * Admin Impersonation Routes (support_rw+ for start/stop, super_admin for list/revoke)
 */
import * as adminImpersonation from "../../services/admin-impersonation.service";
import { readOnlyAuth, superAdminAuth, supportRWAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// support_rw+ access

// super_admin only

// =============================================================================
// Impersonation Routes (support_rw+ for start/stop, super_admin for list/revoke)
// =============================================================================

const impersonationStart = os.admin.impersonation.start
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminImpersonation.startImpersonation(input, context.adminUser.id);
  });

const impersonationStop = os.admin.impersonation.stop
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminImpersonation.stopImpersonation(
      input.sessionId,
      input.reason,
      context.adminUser.id
    );
  });

const impersonationStatus = os.admin.impersonation.status
  .use(supportRWAuth)
  .handler(async ({ context }) => {
    return adminImpersonation.getImpersonationStatus(context.adminUser.id);
  });

const impersonationListActive = os.admin.impersonation.listActive
  .use(superAdminAuth)
  .handler(async () => {
    return adminImpersonation.listActiveSessions();
  });

const impersonationRevoke = os.admin.impersonation.revoke
  .use(superAdminAuth)
  .handler(async ({ input, context }) => {
    return adminImpersonation.revokeSession(input.sessionId, input.reason, context.adminUser.id);
  });

const impersonationHistory = os.admin.impersonation.history
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminImpersonation.getImpersonationHistory(input);
  });

export const impersonationRoutes = {
  start: impersonationStart,
  stop: impersonationStop,
  status: impersonationStatus,
  listActive: impersonationListActive,
  revoke: impersonationRevoke,
  history: impersonationHistory,
};
