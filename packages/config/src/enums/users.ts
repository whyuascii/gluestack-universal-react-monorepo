/**
 * User lifecycle enums — single source of truth.
 */

/** Customer-lifecycle stages used for lifecycle marketing and health scoring. */
export const lifecycleStages = ["new", "activated", "engaged", "at_risk", "churned"] as const;
export type LifecycleStage = (typeof lifecycleStages)[number];
