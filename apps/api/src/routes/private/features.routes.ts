/**
 * Features Routes
 *
 * Todos and dashboard endpoints.
 */

// Actions
import { TodoService } from "../../services/todos.service";
import { DashboardService } from "../../services/dashboard.service";

// Middleware
import { authMiddleware, tenantMiddleware } from "../../middleware";

import { os } from "../_implementer";

// =============================================================================
// Features Domain - Todos Routes
// =============================================================================

const todosList = os.private.features.todos.list
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return TodoService.list(context);
  });

const todosGet = os.private.features.todos.get
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TodoService.get(input, context);
  });

const todosCreate = os.private.features.todos.create
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TodoService.create(input, context);
  });

const todosUpdate = os.private.features.todos.update
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TodoService.update(input, context);
  });

const todosDelete = os.private.features.todos.delete
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TodoService.delete(input, context);
  });

const todosToggle = os.private.features.todos.toggle
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return TodoService.toggle(input, context);
  });

// =============================================================================
// Features Domain - Dashboard Routes
// =============================================================================

const dashboardGetStats = os.private.features.dashboard.getStats
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ context }) => {
    return DashboardService.getStats(context);
  });

const dashboardGetIntegrationStatus = os.private.features.dashboard.getIntegrationStatus
  .use(authMiddleware)
  .handler(async () => {
    return DashboardService.getIntegrationStatus();
  });

const dashboardSendTestEmail = os.private.features.dashboard.sendTestEmail
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return DashboardService.sendTestEmail(context);
  });

const dashboardSendTestNotification = os.private.features.dashboard.sendTestNotification
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return DashboardService.sendTestNotification(context);
  });

const dashboardTrackTestEvent = os.private.features.dashboard.trackTestEvent
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return DashboardService.trackTestEvent(context);
  });

const dashboardTestSubscription = os.private.features.dashboard.testSubscription
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return DashboardService.testSubscription(context);
  });

export const featuresRoutes = {
  todos: {
    list: todosList,
    get: todosGet,
    create: todosCreate,
    update: todosUpdate,
    delete: todosDelete,
    toggle: todosToggle,
  },
  dashboard: {
    getStats: dashboardGetStats,
    getIntegrationStatus: dashboardGetIntegrationStatus,
    sendTestEmail: dashboardSendTestEmail,
    sendTestNotification: dashboardSendTestNotification,
    trackTestEvent: dashboardTrackTestEvent,
    testSubscription: dashboardTestSubscription,
  },
};
