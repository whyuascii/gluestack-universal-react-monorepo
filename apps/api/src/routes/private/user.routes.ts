/**
 * User Routes
 *
 * Me, settings, and analytics (consent) endpoints.
 */
import { db, user, eq } from "@app/database";
import { trackServerEvent } from "@app/analytics/server";

// Actions
import { MeService } from "../../services/me.service";
import { SettingsService } from "../../services/settings.service";

// Middleware
import { authMiddleware, tenantMiddleware, createRBACMiddleware } from "../../middleware";

import { os } from "../_implementer";

// =============================================================================
// User Domain - Me Routes
// =============================================================================

const meGet = os.private.user.me.get.use(authMiddleware).handler(async ({ input, context }) => {
  return MeService.get(input, context);
});

const meSwitchTenant = os.private.user.me.switchTenant
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return MeService.switchTenant(input, context);
  });

// =============================================================================
// User Domain - Settings Routes
// =============================================================================

const settingsUpdateLanguagePreference = os.private.user.settings.updateLanguagePreference
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return SettingsService.updateLanguagePreference(input, context);
  });

const settingsGetNotificationPreferences = os.private.user.settings.getNotificationPreferences
  .use(authMiddleware)
  .handler(async ({ context }) => {
    return SettingsService.getNotificationPreferences(context);
  });

const settingsUpdateNotificationPreferences = os.private.user.settings.updateNotificationPreferences
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    return SettingsService.updateNotificationPreferences(input, context);
  });

const settingsGetMembers = os.private.user.settings.getMembers
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ context }) => {
    return SettingsService.getMembers(context);
  });

const settingsUpdateMemberRole = os.private.user.settings.updateMemberRole
  .use(authMiddleware)
  .use(tenantMiddleware)
  .use(createRBACMiddleware("member", "update"))
  .handler(async ({ input, context }) => {
    return SettingsService.updateMemberRole(input, context);
  });

const settingsRemoveMember = os.private.user.settings.removeMember
  .use(authMiddleware)
  .use(tenantMiddleware)
  .use(createRBACMiddleware("member", "delete"))
  .handler(async ({ input, context }) => {
    return SettingsService.removeMember(input, context);
  });

const settingsUpdateTenant = os.private.user.settings.updateTenant
  .use(authMiddleware)
  .use(tenantMiddleware)
  .use(createRBACMiddleware("tenant", "update"))
  .handler(async ({ input, context }) => {
    return SettingsService.updateTenant(input, context);
  });

const settingsLeaveGroup = os.private.user.settings.leaveGroup
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ context }) => {
    return SettingsService.leaveGroup(context);
  });

// =============================================================================
// User Domain - Analytics Routes (consent management)
// =============================================================================

const analyticsUpdateConsent = os.private.user.analytics.updateConsent
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    await db
      .update(user)
      .set({ analyticsConsent: input.consent })
      .where(eq(user.id, context.user.id));

    // Track consent change (meta-event) - always track this regardless of consent
    trackServerEvent("settings.analytics_consent_changed", context.user.id, {
      consent_level: input.consent,
    });

    return { updated: true };
  });

const analyticsGetConsent = os.private.user.analytics.getConsent
  .use(authMiddleware)
  .handler(async ({ context }) => {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, context.user.id),
      columns: { analyticsConsent: true },
    });

    return { consent: userRecord?.analyticsConsent ?? "anonymous" };
  });

const analyticsAlias = os.private.user.analytics.alias
  .use(authMiddleware)
  .handler(async ({ input, context }) => {
    const userRecord = await db.query.user.findFirst({
      where: eq(user.id, context.user.id),
      columns: { analyticsConsent: true },
    });

    // Only alias if full analytics enabled
    if (userRecord?.analyticsConsent !== "enabled") {
      return { aliased: false };
    }

    // PostHog alias links anonymous ID to user ID
    trackServerEvent("$create_alias", context.user.id, {
      alias: input.anonymousId,
    });

    return { aliased: true };
  });

export const userRoutes = {
  me: {
    get: meGet,
    switchTenant: meSwitchTenant,
  },
  settings: {
    updateLanguagePreference: settingsUpdateLanguagePreference,
    getNotificationPreferences: settingsGetNotificationPreferences,
    updateNotificationPreferences: settingsUpdateNotificationPreferences,
    getMembers: settingsGetMembers,
    updateMemberRole: settingsUpdateMemberRole,
    removeMember: settingsRemoveMember,
    updateTenant: settingsUpdateTenant,
    leaveGroup: settingsLeaveGroup,
  },
  analytics: {
    updateConsent: analyticsUpdateConsent,
    getConsent: analyticsGetConsent,
    alias: analyticsAlias,
  },
};
