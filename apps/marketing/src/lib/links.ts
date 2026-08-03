/**
 * Cross-app link helper for the marketing site.
 *
 * The authenticated app lives on a SEPARATE origin (e.g. app.yourapp.com). Auth
 * CTAs on this marketing site (`/login`, `/signup`, …) must jump to the app — a
 * same-origin `/login` here just 404s (marketing has no auth routes). Everything
 * else (`/features`, `/pricing`, `/contact`, `/download`, …) stays same-origin.
 *
 * `NEXT_PUBLIC_APP_URL` is baked in at build time (static export).
 * TODO: set NEXT_PUBLIC_APP_URL to your real app origin (defaults to a placeholder).
 */

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://app.example.com").replace(/\/+$/, "");

// Route prefixes that live on the AUTH/app origin, not on marketing.
const APP_PATH_PREFIXES = [
  "/login",
  "/signup",
  "/reset-password",
  "/verify-email",
  "/invite",
  "/admin-invite",
];

/**
 * Rewrite an auth/app path to the absolute app-origin URL; leave every other href
 * (marketing pages, external links, anchors) untouched.
 */
export function appHref(href: string): string {
  if (!href || !href.startsWith("/")) return href; // external, hash, or already absolute
  const path = href.split(/[?#]/)[0];
  const isAppPath = APP_PATH_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
  return isAppPath ? `${APP_URL}${href}` : href;
}
