"use client";

/**
 * CookieConsentBanner — sitewide cookie/tracking consent UI (web).
 *
 * Shown on first visit (no stored decision) at the bottom of the viewport.
 * Reopenable anywhere via `openCookieSettings()` (e.g. the footer "Cookie
 * Settings" link).
 *
 * Actions:
 *   • Accept all           → analytics ON
 *   • Reject non-essential → analytics OFF
 *   • Manage settings      → expands per-category toggles + Save preferences
 *
 * Plain semantic HTML + Tailwind ONLY — deliberately no @app/components. This
 * banner mounts on every marketing page; pulling in react-native-web here would
 * drag the whole RNW runtime onto the static marketing critical path.
 *
 * TODO: copy is inline English. Back it with @app/i18n if you localize.
 */

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import {
  acceptAllConsent,
  getConsent,
  hasDecided,
  rejectNonEssentialConsent,
  setConsent,
  subscribeOpenSettings,
} from "@/lib/consent";

// Accessible on/off toggle (role="switch").
function Toggle({
  value,
  disabled,
  onValueChange,
  label,
}: {
  value: boolean;
  disabled?: boolean;
  onValueChange?: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      onClick={() => onValueChange?.(!value)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
        value ? "bg-primary-500" : "bg-outline-300"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          value ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function CategoryRow({
  label,
  description,
  value,
  disabled,
  onValueChange,
}: {
  label: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  onValueChange?: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-row items-start justify-between gap-4 border-t border-outline-100 py-3">
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-sm font-semibold text-content-emphasis">{label}</span>
        <span className="text-xs leading-relaxed text-content-muted">{description}</span>
      </div>
      <Toggle value={value} disabled={disabled} onValueChange={onValueChange} label={label} />
    </div>
  );
}

const actionBtnBase =
  "w-full sm:w-auto rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  const seedFromStore = useCallback(() => {
    setAnalytics(getConsent().analytics);
  }, []);

  useEffect(() => {
    seedFromStore();
    if (!hasDecided()) setVisible(true);
  }, [seedFromStore]);

  useEffect(() => {
    return subscribeOpenSettings(() => {
      seedFromStore();
      setExpanded(true);
      setVisible(true);
    });
  }, [seedFromStore]);

  const handleAcceptAll = useCallback(() => {
    acceptAllConsent();
    setVisible(false);
    setExpanded(false);
  }, []);

  const handleRejectNonEssential = useCallback(() => {
    rejectNonEssentialConsent();
    setVisible(false);
    setExpanded(false);
  }, []);

  const handleSavePreferences = useCallback(() => {
    setConsent({ analytics });
    setVisible(false);
    setExpanded(false);
  }, [analytics]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[100] px-4 pb-4 sm:px-6 sm:pb-6"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie preferences"
    >
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-outline-200 bg-surface-elevated shadow-xl">
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-col gap-2">
            {expanded ? (
              <h2 className="text-lg font-bold text-content-emphasis">Cookie preferences</h2>
            ) : null}
            <p className="text-sm leading-relaxed text-content">
              {expanded
                ? "Choose which optional cookies we may use. Essential cookies are always on because the site cannot function without them."
                : "We use essential cookies to run this site and, with your consent, analytics cookies to understand how it is used."}
            </p>
            <Link
              href="/cookies"
              className="text-sm font-medium text-content-link transition-colors hover:text-primary-500"
            >
              Cookie Policy
            </Link>
          </div>

          {expanded ? (
            <div className="flex flex-col">
              <CategoryRow
                label="Essential"
                description="Required for security and to remember your cookie choice. Always on."
                value
                disabled
              />
              <CategoryRow
                label="Analytics"
                description="Helps us understand usage so we can improve the product. Loads only after you opt in."
                value={analytics}
                onValueChange={setAnalytics}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            {expanded ? (
              <button
                type="button"
                onClick={handleSavePreferences}
                className={`${actionBtnBase} bg-primary-500 text-content-inverse hover:bg-primary-600`}
              >
                Save preferences
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className={`${actionBtnBase} border border-outline-300 text-content hover:border-primary-500`}
                >
                  Manage
                </button>
                <button
                  type="button"
                  onClick={handleRejectNonEssential}
                  className={`${actionBtnBase} border border-outline-300 text-content hover:border-primary-500`}
                >
                  Reject non-essential
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className={`${actionBtnBase} bg-primary-500 text-content-inverse hover:bg-primary-600`}
                >
                  Accept all
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CookieConsentBanner;
