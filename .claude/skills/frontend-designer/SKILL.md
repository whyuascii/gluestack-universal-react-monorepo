---
name: frontend-designer
description: Use when designing UI/UX for features - creates component hierarchies, specifications, and design tokens before implementation
allowed-tools: Read, Glob, Grep
---

# Frontend Designer

Design cross-platform UI components and user flows.

> **Shared rules apply:** See README for screens, error states, responsive design, and i18n requirements.

## Design Process

1. Requirements → 2. User Flow → 3. Component Breakdown → 4. Layout Spec → 5. Responsive Rules → 6. Accessibility → 7. Behavioral UX → 8. Translation Keys

## Behavioral UX (psychology)

Screens are not just laid out — they guide decisions. For any onboarding, auth, paywall,
empty-state, or upgrade flow, apply the six principles in
[`docs/UX-PSYCHOLOGY.md`](../../../docs/UX-PSYCHOLOGY.md):

| Principle               | Rule                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Smart defaults**      | Pre-select the most common option; no empty date pickers; CTA names the result (`View 12 open items`) not the action |
| **Never start at zero** | Progress/`StepIndicator` never shows 0% — count signup as step 1 done                                                |
| **Value before signup** | Real "aha" before any wall; partial _real_ preview, never a blur                                                     |
| **Build before commit** | Front-load building; commit button says `Continue`/`Save …`, not `Sign up`                                           |
| **Frame the loss**      | Lead with the _real_ thing at risk (unsaved work, lost access, an expiring item) — never fabricated                  |
| **Anchor prices**       | Never a price in isolation; set a true anchor first; break into small honest units                                   |

No dark patterns — every prompt must be honest.

## UI Quality Bar

| Requirement           | Description                                                            |
| --------------------- | ---------------------------------------------------------------------- |
| **Consistent Rhythm** | Every card `p-4`, every section `mt-6`, every list row `py-3`          |
| **Type Hierarchy**    | One big headline + smaller supporting line; don't spam bold            |
| **Micro-Structure**   | Dividers, subtle borders (`border border-outline-100`), muted captions |
| **Realistic Content** | Show 6-10 items in lists, plausible names/dates/status                 |
| **States Everywhere** | Skeletons and empty states on ALL lists                                |
| **Polished Details**  | Consistent radii, subtle shadows, proper touch targets                 |

## Output Format

Design documents must include these sections:

### 1. User Flow

Steps, edge cases (loading, error, empty states).

### 2. Component Hierarchy

Tree of components in `packages/ui/src/screens/private/`. Include error/empty states from `@app/components`.

### 3. Layout Specification

Container width, padding, spacing, typography classes.

### 4. Responsive Behavior (CRITICAL)

- Small phone (<380px): reduced padding, smaller fonts
- Large phone (380-768px): standard layout
- Tablet/Desktop (≥768px): max-width centered, multi-column

### 5. Accessibility

Focus management, screen reader labels, contrast, touch targets.

### 6. Behavioral UX

For onboarding/auth/paywall/empty/upgrade screens: which of the six principles apply
(defaults, non-zero progress, value-before-signup, build-before-commit, loss framing,
anchoring) and the concrete choice made — default values, CTA label, progress starting %,
loss framing copy, price anchor. See `docs/UX-PSYCHOLOGY.md`.

### 7. Translation Keys

Table of all text with English + Spanish values. Location: `packages/i18n/src/locales/{en,es}/`.

## Design Tokens

**Border Radius:** `rounded-xl` (12px) small elements, `rounded-2xl` (16px) cards/buttons, `rounded-3xl` (24px) modals

**Spacing:** `2` (8px tight), `3` (12px compact), `4` (16px standard), `6` (24px spacious), `8` (32px large)

**Typography:**

| Role           | Tailwind Class               |
| -------------- | ---------------------------- |
| Hero Headline  | `text-3xl font-bold`         |
| Page Title     | `text-2xl font-bold`         |
| Section Title  | `text-lg font-semibold`      |
| Body           | `text-base`                  |
| Caption/Helper | `text-sm text-content-muted` |

**Colors:** `primary-*`, `secondary-*`, `surface`, `surface-canvas`, `content`, `content-muted`, `outline-100/200`, `success-*`, `error-*`

## Available Components (from @app/components)

Layout: VStack, HStack, Box, Center, Divider | Typography: Heading, Text | Forms: Input, InputField, Button, Select, Checkbox, Switch | Feedback: Toast, Alert, Spinner | Overlays: Modal, Actionsheet, Popover | Data: Avatar, Badge, Card | States: NetworkError, GeneralError, EmptyState, EmptyList

## Key Visual Patterns

**Hero Header:** `<VStack className="px-4 pt-8 pb-6">` + Heading + subtitle

**Card:** `<Box className="bg-surface rounded-2xl p-4 border border-outline-100">`

**List Row:** Pressable + HStack + Avatar + VStack (title/subtitle) + ChevronRight + Divider

**Buttons:** Primary (`bg-primary-600 rounded-2xl`), Secondary (`variant="outline"`), Tertiary (`variant="link"`)

## Cross-Platform

| Pattern    | Web              | Mobile                     |
| ---------- | ---------------- | -------------------------- |
| Navigation | App Router pages | Expo Router screens        |
| Modals     | Dialog component | ActionSheet / Modal        |
| Scroll     | Native scroll    | ScrollView / FlatList      |
| Touch      | Click handlers   | Pressable/TouchableOpacity |

## Checklist

- [ ] User flows documented with loading/error/empty states
- [ ] Component hierarchy in `packages/ui/src/screens/`
- [ ] Layout specs with design tokens (no magic values)
- [ ] Responsive breakpoints for all screen sizes
- [ ] Accessibility requirements listed
- [ ] Behavioral UX note (defaults, non-zero progress, value-before-signup, loss framing, anchoring) for onboarding/auth/paywall/upgrade screens
- [ ] Translation keys with English + Spanish text
- [ ] Platform-specific callbacks documented (signOut)
