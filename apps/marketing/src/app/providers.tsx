"use client";

/**
 * LIGHT marketing providers.
 *
 * The marketing site is a static export with ZERO react-native-web. Unlike
 * apps/web (which wraps GluestackUIProvider + SafeAreaProvider + QueryClient for
 * its authenticated app), the public site needs only lightweight, genuinely
 * sitewide concerns:
 *
 *   1. Analytics/consent — PostHog is loaded ONLY after the visitor grants
 *      analytics consent (see @/lib/consent → applyConsentToServices). The
 *      PostHogProvider itself is inert until posthog is initialized.
 *   2. i18next client provider — mounted so client widgets (e.g. a localized
 *      cookie banner) can use `useTranslation`. TODO: currently the banner uses
 *      inline English; wire real namespaces when you localize.
 *   3. Deferred bottom-of-page widget — the CookieConsentBanner, loaded with
 *      `ssr:false` so it never touches the static HTML or the first-load JS.
 *
 * Deliberately NOT here (all require @app/ui / RNW): GluestackUIProvider,
 * SafeAreaProvider, QueryClientProvider.
 */

import { PostHogProvider } from "@app/analytics/web";
import i18n from "@app/i18n/web";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import { applyConsentToServices, getConsent } from "@/lib/consent";

// Bottom-of-page, non-critical client widget. It never paints above the fold, so
// it stays out of the server render and the first-load JS. Nothing
// tracking-related runs before consent regardless (the default is "denied").
const CookieConsentBanner = dynamic(
  () => import("@/components/CookieConsentBanner").then((m) => m.CookieConsentBanner),
  { ssr: false }
);

export function Providers({ children }: { children: React.ReactNode }) {
  // Apply the stored consent decision to analytics on load. PostHog only
  // initializes here if the visitor previously granted analytics consent.
  useEffect(() => {
    applyConsentToServices(getConsent());
  }, []);

  return (
    <PostHogProvider>
      <I18nextProvider i18n={i18n}>
        {children}
        <CookieConsentBanner />
      </I18nextProvider>
    </PostHogProvider>
  );
}
