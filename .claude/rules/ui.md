# UI Development Rules

Applies to: `packages/ui/**`, `packages/components/**`

- ALL screens live in `packages/ui/src/screens/` — never in `apps/web/` or `apps/mobile/`
- Apps only contain thin routing wrappers that import from `@app/ui/screens`
- ALL user-facing text must use `useTranslation()` — no hardcoded strings
- Use `@app/components` primitives — never raw `<div>`, `<span>`, or `<View>`
- Use design system tokens from `packages/tailwind-config/DESIGN-SYSTEM.md` — no magic color/size values
- Token priority: project **semantic** tokens (surfaces, content, brand) → Tailwind utilities (`rounded-lg`, `gap-4`) → Gluestack `gs-`-prefixed classes (last resort)
- Never use generic grays (`bg-gray-50`, `text-gray-500`) or raw Gluestack defaults (`bg-background-0`, `text-typography-700`) when a semantic token exists
- Every screen must handle: loading state, error state, empty state
- Use `useWindowDimensions` for responsive breakpoints, not CSS media queries alone
- Export screens through the barrel chain: `Screen.tsx` → `index.ts` → `private/index.ts` → `screens/index.ts`

## Behavioral UX

For any onboarding, auth, paywall, empty-state, or upgrade screen, apply the six
principles in [`docs/UX-PSYCHOLOGY.md`](../../docs/UX-PSYCHOLOGY.md). Enforceable rules:

- **Smart defaults** — pre-select the most common option in every selection field; never ship an empty date picker; CTAs name the result (`View 12 open items`), not the action (`Search`). Default only to what genuinely fits most users — never to the paid tier.
- **Never start at zero** — `StepIndicator`/progress meters must never show 0% or "step 0"; count signup/invite-acceptance as step 1 already complete.
- **Value before signup** — a first-time visitor reaches a real "aha" (a rendered result, a populated view) before any signup/payment wall; gated previews show a partial _real_ result, never a blur.
- **Build before commit** — front-load building (a config, a team, a workspace name) ahead of the credentials step; the commit button reads `Continue`/`Save …`, not `Sign up`; persist in-progress work across the auth boundary.
- **Frame the loss** — retention/action prompts lead with the concrete thing at risk, using the product's _real_ stakes (unsaved work, lost access, an expiring item). Never fabricate a loss or a countdown.
- **Anchor prices** — never show a price in isolation; set a true anchor first (higher tier, per-seat breakdown, replaced real-world cost); break big numbers into small honest units.
- **No dark patterns** — every prompt must be honest: no fake scarcity, no hostage-held output, no defaulting users into charges.
