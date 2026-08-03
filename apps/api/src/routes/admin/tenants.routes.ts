/**
 * Admin Tenants Routes (read_only+ for read, support_rw+ for write)
 */
import * as adminTenants from "../../services/admin-tenants.service";
import { readOnlyAuth, supportRWAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// support_rw+ access

// =============================================================================
// Tenants Routes (read_only+ for read, support_rw+ for write)
// =============================================================================

const tenantsList = os.admin.tenants.list.use(readOnlyAuth).handler(async ({ input }) => {
  return adminTenants.listTenants(input);
});

const tenantsGet = os.admin.tenants.get.use(readOnlyAuth).handler(async ({ input }) => {
  return adminTenants.getTenantDetail(input.tenantId);
});

const tenantsAddNote = os.admin.tenants.addNote
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminTenants.addTenantNote(input.tenantId, input.note, context.adminUser.id);
  });

const tenantsDeleteNote = os.admin.tenants.deleteNote
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminTenants.deleteTenantNote(input.tenantId, input.noteId, context.adminUser.id);
  });

const tenantsGetActivity = os.admin.tenants.getActivity
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminTenants.getTenantActivity(input.tenantId, input.days);
  });

const tenantsGetSubscriptions = os.admin.tenants.getSubscriptions
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminTenants.getTenantSubscriptions(input.tenantId);
  });

export const tenantsRoutes = {
  list: tenantsList,
  get: tenantsGet,
  addNote: tenantsAddNote,
  deleteNote: tenantsDeleteNote,
  getActivity: tenantsGetActivity,
  getSubscriptions: tenantsGetSubscriptions,
};
