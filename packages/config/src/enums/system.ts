/**
 * System / health enums — single source of truth.
 *
 * Three intentionally distinct vocabularies: component health, aggregate system status,
 * and discrete job/run outcomes. Keep them separate — they are not interchangeable.
 */

/** Health of an individual dependency/component. */
export const serviceHealthStatuses = ["healthy", "degraded", "down"] as const;
export type ServiceHealthStatus = (typeof serviceHealthStatuses)[number];

/** Aggregate system status surfaced on public/admin health endpoints. */
export const systemStatuses = ["ok", "degraded", "error"] as const;
export type SystemStatus = (typeof systemStatuses)[number];

/** Discrete outcome of a job/run/webhook delivery. */
export const jobRunStatuses = ["success", "failed", "pending"] as const;
export type JobRunStatus = (typeof jobRunStatuses)[number];
