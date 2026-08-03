"use client";

/**
 * CookieSettingsButton — footer "Cookie Settings" trigger.
 *
 * The ONLY interactive island in the otherwise server-rendered footer. Clicking
 * it asks the mounted <CookieConsentBanner> to reopen in "manage" mode via the
 * consent store's event channel.
 */

import * as React from "react";
import { openCookieSettings } from "@/lib/consent";

export function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className="text-left text-sm text-white/70 transition-colors hover:text-accent-500"
    >
      {label}
    </button>
  );
}

export default CookieSettingsButton;
