---
name: appstore-review-compliance
description: Use when preparing a React Native/Expo app to pass Apple App Store and Google Play review — the common auto-rejection blockers.
---

# App Store & Play Review Compliance

The items below are the common **auto-rejection** blockers for an Expo/React Native app,
with where each lives in code. Work top-down before submitting.

## iOS Privacy Manifest (auto-reject if missing)

Add `ios.privacyManifests` in `app.config.js`. Required-Reason API codes for a typical app:

- `NSPrivacyAccessedAPICategoryUserDefaults` → `CA92.1`
- `NSPrivacyAccessedAPICategoryFileTimestamp` → `C617.1`
- `NSPrivacyAccessedAPICategoryDiskSpace` → `E174.1`
- `NSPrivacyAccessedAPICategorySystemBootTime` → `35F9.1`

Plus `NSPrivacyTracking: true` + tracking domains (AdMob:
`googleads.g.doubleclick.net`, etc.) and `NSPrivacyCollectedDataTypes`. **App Store Connect
privacy labels MUST match the manifest** — mismatch is its own rejection.

## ATT (App Tracking Transparency)

If using AdMob / IDFA: install `expo-tracking-transparency`, call
`requestTrackingPermissionsAsync()` **before ads init**, and **fail open** to
non-personalized ads if denied.

## Account deletion (Apple + Google — a top rejection)

- In-app delete lives in Settings/Profile: confirm + re-auth, then a server **CASCADE**
  delete (DB rows, UGC, storage, analytics/PostHog person, cancel subscriptions, send email,
  write audit log).
- Apple: if **Sign in with Apple** is used, you must also revoke the SIWA token
  (`POST https://appleid.apple.com/auth/revoke`).
- Google: requires a **public web `/delete-account` URL** (email + OTP) listed in Data Safety.

## Paywall (Apple 3.1.x)

Every iOS paywall must have:

- A **Restore Purchases** button.
- Price shown from **StoreKit / RevenueCat offering** — never hardcoded.
- Auto-renew / cancel terms.
- **Terms of Use + Privacy Policy** links.
- **NO** promo/coupon fields on iOS. **NO** external payment links on iOS.

Gate web/seat-based billing (Polar or Stripe) behind a contact form on iOS. Guard
everything with `Platform.OS` so web keeps its own billing provider.

## Sign in with Apple

Required **only if** the app offers social login (Google, etc.). Email/password-only apps do
not need it.

## Android specifics

- Declare `foregroundServiceType` for any foreground service. **Geofencing is banned as an
  FGS** → use the Geofence API instead.
- Use the **Photo Picker**, not broad `READ_MEDIA_*` permissions.
- Audit permissions down to only what's actually used.

## Store-console items (owner must do — non-code)

- **App Store Connect:** privacy labels, encryption declaration, real screenshots, support
  URL, a review test account, updated age rating.
- **Play Console:** Data Safety (incl. the web deletion URL), content rating, target SDK 35,
  AAB upload, arm64.

## Billing rule (both stores)

**Digital** goods must use native IAP on mobile (RevenueCat), **not** external web-billing
links on iOS. Seat-based **B2B** billing stays on the web provider (Polar/Stripe), **not**
routed through iOS IAP.

## Account deletion — required by BOTH stores (deep dive)

In-app account deletion **and** the public web deletion URL are hard requirements:
**Apple Guideline 5.1.1(v)** (apps with account creation must offer in-app deletion)
and **Google Play Data Safety** (a deletion path + a publicly reachable web URL that
does not require the app). Implement both (see the `security-patterns` skill for the
erasure pattern):

- Server logic: a `performAccountDeletion(userId, { source, reason })` service in
  `apps/api/src/services/account-deletion.service.ts` (idempotent HARD delete +
  cascade + billing-provider cancel + OAuth revoke + analytics delete + audit + email).
- In-app path: a `deleteAccount` procedure scoped to `context.user.id` only + re-auth
  (verify password), behind `authMiddleware`.
- Public web path: e.g. `/delete-account`, unauthenticated but email + 6-digit **OTP**
  verified (hashed, short TTL, rate-limited, no-enumeration). This is the URL
  that must be listed in Play Data Safety.
- Apple SIWA + Google OAuth token revocation (env-gated), e.g. in
  `apps/api/src/lib/oauth-revocation.ts`.

## Test ad units in a production build (Google policy flag)

Shipping a **live** build wired to Google's TEST AdMob unit IDs
(`ca-app-pub-3940256099942544/…`) is an AdMob **policy violation** (invalid traffic)
and a likely rejection. Audit every production env source before submit:

- `apps/mobile/eas.json` → `build.<profile>.env` (production profile).
- `apps/mobile/.env.production` (and any other `.env.*` bundled into the release).

**Common failure:** the app/banner IDs get switched to real publisher units but
interstitial/rewarded units are left on Google TEST IDs in one `.env.*`. Grep every
production env source for `ca-app-pub-3940256099942544` and replace with real AdMob
unit IDs (or gate test IDs strictly behind `__DEV__`/non-production) before a store build.

## App Completeness — remove placeholder UI (Apple 2.1)

Before submitting, strip every non-functional **"Coming soon"**, disabled/placeholder
button, dead link, and stub screen from the shipped build. Apple **Guideline 2.1 (App
Completeness)** rejects apps that look unfinished. Guard incomplete features behind a
feature flag that is OFF in the release, or remove them from navigation — don't ship a
tappable dead end.

## UGC moderation for closed tenants (Apple 1.2 / UGC)

Even though tenant content may be inside a **closed tenant** (invite-only, not a public
feed), any user-generated content surface (announcements, notes, comments) still
needs a **Report** affordance and a moderation story:

- A **Report** control on UGC is required — a `mailto:` to support (e.g.
  `support@yourdomain.com`) is an acceptable minimal implementation.
- **Document the moderation model in App Review notes**: explain that tenants are
  closed/invite-only, that admins can remove members and content, and how reports reach
  the team. Reviewers reject UGC apps that lack a visible report path even for private
  audiences.
