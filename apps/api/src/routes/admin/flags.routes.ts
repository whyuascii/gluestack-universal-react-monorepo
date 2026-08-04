/**
 * Admin Flags Routes (read_only+ for read, support_rw+ for write)
 */
import * as adminFlags from "../../services/admin-flags.service";
import { readOnlyAuth, supportRWAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// support_rw+ access

// =============================================================================
// Flags Routes (read_only+ for read, support_rw+ for write)
// =============================================================================

const flagsList = os.admin.flags.list.use(readOnlyAuth).handler(async ({ input }) => {
  return adminFlags.listFlags(input);
});

const flagsSet = os.admin.flags.set.use(supportRWAuth).handler(async ({ input, context }) => {
  return adminFlags.setFlag(input, context.adminUser.id);
});

const flagsRemove = os.admin.flags.remove.use(supportRWAuth).handler(async ({ input, context }) => {
  return adminFlags.removeFlag(input.flagId, input.reason, context.adminUser.id);
});

const flagsGetForTarget = os.admin.flags.getForTarget
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminFlags.getFlagsForTarget(input.targetType, input.targetId);
  });

export const flagsRoutes = {
  list: flagsList,
  set: flagsSet,
  remove: flagsRemove,
  getForTarget: flagsGetForTarget,
};
