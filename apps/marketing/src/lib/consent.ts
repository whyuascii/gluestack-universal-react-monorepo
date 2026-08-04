"use client";

/**
 * Cookie / tracking consent store (web) — generic template.
 *
 * Single source of truth for what non-essential tracking the visitor has
 * allowed. Essential cookies (security, remembering this very choice) are always
 * on. Everything else — product analytics (PostHog) — defaults to DENIED until
 * the user makes an explicit choice.
 *
 * Public API:
 *   getConsent(), setConsent(), hasDecided()
 *   acceptAllConsent(), rejectNonEssentialConsent()
 *   subscribe(cb), useConsent()
 *   openCookieSettings(), subscribeOpenSettings(cb)
 *   applyConsentToServices()
 *
 * TODO: if you add advertising or other tracking categories, extend ConsentState
 * and applyConsentToServices() accordingly.
 */

import { analytics, optIn, optOut } from "@app/analytics/web";
import { useSyncExternalStore } from "react";

// TODO: change this key if you fork the product (namespaced to avoid collisions).
export const CONSENT_STORAGE_KEY = "app.cookie-consent.v1";
export const CONSENT_CHANGED_EVENT = "app:cookie-consent:changed";
export const OPEN_SETTINGS_EVENT = "app:cookie-settings:open";

export interface ConsentState {
  /** Always true — required for the service to function. */
  essential: true;
  /** Product analytics (PostHog). */
  analytics: boolean;
  /** ISO timestamp of the user's decision, or null if undecided. */
  decidedAt: string | null;
}

const DEFAULT_CONSENT: ConsentState = {
  essential: true,
  analytics: false,
  decidedAt: null,
};

const isBrowser = (): boolean => typeof window !== "undefined";

function readStorage(): ConsentState {
  if (!isBrowser()) return DEFAULT_CONSENT;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ConsentState>;
      return {
        essential: true,
        analytics: parsed.analytics === true,
        decidedAt: typeof parsed.decidedAt === "string" ? parsed.decidedAt : null,
      };
    }
  } catch {
    // fall through to default
  }
  return DEFAULT_CONSENT;
}

function writeStorage(state: ConsentState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / disabled (private mode). Consent stays in-memory for the
    // session; non-essential tracking simply stays denied, which is safe.
  }
}

let current: ConsentState = readStorage();
const listeners = new Set<() => void>();

function emit(): void {
  for (const l of listeners) l();
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: current }));
  }
}

if (isBrowser()) {
  window.addEventListener("storage", (e) => {
    if (e.key === CONSENT_STORAGE_KEY) {
      current = readStorage();
      for (const l of listeners) l();
      applyConsentToServices(current);
    }
  });
}

// ─── Read API ────────────────────────────────────────────────────────────────

export function getConsent(): ConsentState {
  return current;
}

export function hasDecided(): boolean {
  return current.decidedAt !== null;
}

export function hasAnalyticsConsent(): boolean {
  return current.analytics === true;
}

// ─── Write API ───────────────────────────────────────────────────────────────

export function setConsent(patch: Partial<Omit<ConsentState, "essential" | "decidedAt">>): void {
  current = {
    essential: true,
    analytics: patch.analytics ?? current.analytics,
    decidedAt: new Date().toISOString(),
  };
  writeStorage(current);
  applyConsentToServices(current);
  emit();
}

export function acceptAllConsent(): void {
  setConsent({ analytics: true });
}

export function rejectNonEssentialConsent(): void {
  setConsent({ analytics: false });
}

// ─── Subscriptions ───────────────────────────────────────────────────────────

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useConsent(): ConsentState {
  return useSyncExternalStore(subscribe, getConsent, () => DEFAULT_CONSENT);
}

/** Ask the mounted banner to reopen in "manage settings" mode. */
export function openCookieSettings(): void {
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT));
  }
}

/** Banner subscribes to reopen requests. Returns an unsubscribe function. */
export function subscribeOpenSettings(cb: () => void): () => void {
  if (!isBrowser()) return () => {};
  const handler = () => cb();
  window.addEventListener(OPEN_SETTINGS_EVENT, handler);
  return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handler);
}

// ─── Applying consent to real services ───────────────────────────────────────

/**
 * Reflect the current consent into PostHog. PostHog is initialized lazily — only
 * when analytics consent is granted (never loads before the user opts in). If
 * consent is later withdrawn we opt out so no further events are captured.
 *
 * Safe to call with the undecided default: it keeps everything off.
 */
export function applyConsentToServices(state: ConsentState = current): void {
  if (!isBrowser()) return;
  if (state.analytics) {
    void analytics.init();
    optIn();
  } else {
    optOut();
  }
}
