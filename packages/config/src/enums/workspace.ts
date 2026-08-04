/**
 * Workspace / invitation enums — single source of truth.
 */

/** Kinds of tenant/workspace the shell supports out of the box. */
export const workspaceTypes = ["family", "organization"] as const;
export type WorkspaceType = (typeof workspaceTypes)[number];

/** Reasons a bulk invite may be skipped for a given address. */
export const inviteSkipReasons = [
  "already_member",
  "already_invited",
  "email_failed",
  "invalid_format",
] as const;
export type InviteSkipReason = (typeof inviteSkipReasons)[number];
