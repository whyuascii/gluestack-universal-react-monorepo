/**
 * Admin Audit Routes (read_only+)
 */
import * as adminAudit from "../../services/admin-audit.service";
import { readOnlyAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// =============================================================================
// Audit Routes (read_only+)
// =============================================================================

const auditList = os.admin.audit.list.use(readOnlyAuth).handler(async ({ input }) => {
  return adminAudit.listAuditLogs(input);
});

const auditGet = os.admin.audit.get.use(readOnlyAuth).handler(async ({ input }) => {
  return adminAudit.getAuditLog(input.logId);
});

const auditGetForTarget = os.admin.audit.getForTarget
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminAudit.getAuditLogsForTarget(
      input.targetType,
      input.targetId,
      input.page,
      input.limit
    );
  });

const auditSummary = os.admin.audit.summary.use(readOnlyAuth).handler(async ({ input }) => {
  return adminAudit.getAuditSummary(input.from, input.to);
});

export const auditRoutes = {
  list: auditList,
  get: auditGet,
  getForTarget: auditGetForTarget,
  summary: auditSummary,
};
