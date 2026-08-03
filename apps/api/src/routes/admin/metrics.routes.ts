/**
 * Admin Metrics Routes (read_only+)
 */
import { AdminMetricsService } from "../../services/admin-metrics.service";
import { readOnlyAuth } from "./_auth";
import { os } from "../_implementer";

const adminActions = new AdminMetricsService();

// read_only+ access

// =============================================================================
// Metrics Routes (read_only+)
// =============================================================================

const metricsOverview = os.admin.metrics.overview.use(readOnlyAuth).handler(async () => {
  return adminActions.getOverview();
});

const metricsEngagement = os.admin.metrics.engagement
  .use(readOnlyAuth)
  .handler(async ({ input }) => {
    return adminActions.getEngagement(input.period);
  });

const metricsRevenue = os.admin.metrics.revenue.use(readOnlyAuth).handler(async () => {
  return adminActions.getRevenue();
});

const metricsCohorts = os.admin.metrics.cohorts.use(readOnlyAuth).handler(async ({ input }) => {
  return adminActions.getCohorts(input.months);
});

export const metricsRoutes = {
  overview: metricsOverview,
  engagement: metricsEngagement,
  revenue: metricsRevenue,
  cohorts: metricsCohorts,
};
