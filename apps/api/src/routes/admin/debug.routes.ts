/**
 * Admin Debug Routes (read_only+ for read, support_rw+ for replay)
 */
import * as adminDebug from "../../services/admin-debug.service";
import { readOnlyAuth, supportRWAuth } from "./_auth";
import { os } from "../_implementer";

// read_only+ access

// support_rw+ access

// =============================================================================
// Debug Routes (read_only+ for read, support_rw+ for replay)
// =============================================================================

const debugListWebhookEvents = os.admin.debug.listWebhookEvents
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminDebug.listWebhookEvents(input);
  });

const debugGetWebhookEvent = os.admin.debug.getWebhookEvent
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminDebug.getWebhookEvent(input.eventId);
  });

const debugReplayWebhookEvent = os.admin.debug.replayWebhookEvent
  .use(supportRWAuth)
  .handler(async ({ input, context }) => {
    return adminDebug.replayWebhookEvent(input.eventId, input.reason, context.adminUser.id);
  });

const debugSystemStatus = os.admin.debug.systemStatus.use(readOnlyAuth).handler(async () => {
  return adminDebug.getSystemStatus();
});

const debugHealthCheck = os.admin.debug.healthCheck.use(readOnlyAuth).handler(async () => {
  return adminDebug.healthCheck();
});

export const debugRoutes = {
  listWebhookEvents: debugListWebhookEvents,
  getWebhookEvent: debugGetWebhookEvent,
  replayWebhookEvent: debugReplayWebhookEvent,
  systemStatus: debugSystemStatus,
  healthCheck: debugHealthCheck,
};
