/**
 * Billing Routes
 *
 * Subscription status, checkout, portal, and RevenueCat linking endpoints.
 */
import {
  getTenantEntitlements,
  getProvider,
  getSubscription,
  linkRevenueCatPurchase,
} from "@app/subscriptions/server";

// Middleware
import { authMiddleware, tenantMiddleware } from "../../middleware";

// Utils
import { throwError } from "../../lib/errors";

import { os } from "../_implementer";

// =============================================================================
// Billing Domain
// =============================================================================

const billingStatus = os.private.billing.status
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ context }) => {
    return getTenantEntitlements(context.tenant.id);
  });

const billingCheckout = os.private.billing.checkout
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ input, context }) => {
    try {
      const provider = getProvider("polar");
      if (!provider.createCheckout) {
        throwError("BAD_REQUEST", "errors.billing.checkoutNotSupported");
      }

      const result = await provider.createCheckout({
        tenantId: context.tenant.id,
        userId: context.user.id,
        planId: input.planId,
        successUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/settings/billing?success=true`,
      });

      return { checkoutUrl: result.checkoutUrl };
    } catch (error) {
      console.error("[Billing] Checkout error:", error);
      throwError("BAD_REQUEST", "errors.billing.checkoutFailed");
    }
  });

const billingPortal = os.private.billing.portal
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ context }) => {
    try {
      // Get subscription to find provider and customerId
      const subscription = await getSubscription(context.tenant.id);
      if (!subscription?.polarCustomerId) {
        throwError("NOT_FOUND", "errors.billing.noSubscription");
      }

      const provider = getProvider("polar");
      if (!provider.createPortalSession) {
        throwError("BAD_REQUEST", "errors.billing.portalNotSupported");
      }

      const result = await provider.createPortalSession(subscription.polarCustomerId);
      return { portalUrl: result.portalUrl };
    } catch (error) {
      console.error("[Billing] Portal error:", error);
      throwError("NOT_FOUND", "errors.billing.noSubscription");
    }
  });

const billingLinkRevenuecat = os.private.billing.linkRevenuecat
  .use(authMiddleware)
  .use(tenantMiddleware)
  .handler(async ({ input, context }) => {
    try {
      await linkRevenueCatPurchase(context.tenant.id, context.user.id, input.appUserId);
      return { linked: true };
    } catch (error) {
      console.error("[Billing] Link RevenueCat error:", error);
      throwError("BAD_REQUEST", "errors.billing.linkFailed");
    }
  });

export const billingRoutes = {
  status: billingStatus,
  checkout: billingCheckout,
  portal: billingPortal,
  linkRevenuecat: billingLinkRevenuecat,
};
