---
name: rnw-nativewind-gotchas
description: Use when a style/layout bug appears on web-but-not-native (or vice versa) in this react-native-web + NativeWind + Gluestack monorepo — truncation, wrapping, padding/gap, icons, flex collapse, dropdowns.
---

# React-Native-Web + NativeWind Gotchas

Every bug below is a real, recurring divergence between web (react-native-web) and native
(React Native). The pattern is almost always: **a Tailwind class that emits real CSS on web
has no RN StyleSheet equivalent on native — or vice versa.** When something looks right in
the browser but broken on device (or the reverse), start here.

> **Shared rules apply:** use `@app/components` primitives + design-system tokens, never raw
> elements or hardcoded colors.

## 1. Lucide icons render wrong on native

`className="w-4 h-4 text-primary-500"` works on WEB because RNW/lucide-react resolve color
via CSS `currentColor` and width/height via CSS. On NATIVE, `lucide-react-native` reads
`size`/`color` **props** — the className never maps to them, so the icon renders default
size (24) and black. It only breaks on device.

Fix — register a one-time global `cssInterop` for lucide at each app entry, or pass explicit props:

```tsx
// Preferred: once per app entry (web + native)
import { registerLucideIconInterop } from "@app/ui/utils/lucide-nativewind";
registerLucideIconInterop();

// Or per-usage — keep className for web, add explicit props for native:
<Check size={16} color={tokens.primary500} className="w-4 h-4 text-primary-500" />;
```

## 2. ScrollView contentContainer padding/gap is dropped on web

NativeWind's `contentContainerClassName` padding + gap is **not applied on
react-native-web** → content sits edge-to-edge (a Modal looked like "one big blob") and
rows have no spacing.

```tsx
// ❌ padding/gap silently dropped on web
<ScrollView contentContainerClassName="p-4 gap-3">
  {rows}
</ScrollView>

// ✅ put spacing on an INNER wrapper inside the ScrollView
<ScrollView>
  <VStack className="p-4 gap-3">{rows}</VStack>
</ScrollView>
```

Same root cause: a **horizontal** ScrollView's `gap-x-*` vanishes on web → use per-item
`mr-*` instead of container gap.

## 3. Text truncation vs wrap

RNW renders `<Text>` with `white-space: pre-wrap`, so `numberOfLines={1}` **alone does not
truncate on web** — long titles wrap oddly.

```tsx
// ❌ wraps on web
<Text numberOfLines={1}>{longTitle}</Text>

// ✅ emit real ellipsis CSS on web; keep the flex chain able to shrink
<HStack className="flex-nowrap overflow-hidden">
  <Text
    numberOfLines={1}
    className="shrink min-w-0 web:truncate web:whitespace-nowrap"
  >
    {longTitle}
  </Text>
</HStack>
```

`web:truncate web:whitespace-nowrap` emits `white-space:nowrap; overflow:hidden;
text-overflow:ellipsis`. The flexible part must be `shrink min-w-0` or it won't clip.

## 4. Flex collapse — `flex-1` child shrinks to nothing

`@app/components` VStack/HStack/Box bake `min-h-0`/`min-w-0` into their web base (to mimic
RN flex behavior). So a `flex-1` child (= `flex-basis: 0%`) **collapses toward zero
height/width** under any bounded-height ancestor → rows overlap (a common card-list bug).

```tsx
// ❌ collapses to ~0 height under a bounded parent
<VStack className="flex-1">…</VStack>

// ✅ natural content height below the breakpoint; flex-1 only where a bounded parent is intended
<VStack className="shrink-0 lg:flex-1">…</VStack>
```

## 5. Heading renders in body font

The `Heading` primitive's web base string ends in `font-sans`. tailwind-merge lets that
**win over** the primitive's own `font-heading` → headings silently render in the body face.

```tsx
// ✅ force the display face explicitly on every heading that needs it
<Heading className="font-display">Coverage</Heading>
```

## 6. Gluestack `Menu` doesn't select on mouse click

`Menu` with `selectionMode="single"` + `onSelectionChange` **does not fire on a real mouse
click on web** (only keyboard Enter) — react-aria's DOM press props don't propagate through
the RN `Pressable`.

```tsx
// ✅ put an explicit onPress on each MenuItem; keep closeOnSelect; derive state yourself
<MenuItem key={opt.value} closeOnSelect onPress={() => setValue(opt.value)}>
  <MenuItemLabel>{opt.label}</MenuItemLabel>
</MenuItem>
```

## 7. Gluestack `Select` shows a stale label

`initialLabel` is a **one-time** value that never updates when `selectedValue` changes
externally → the trigger shows a stale / out-of-sync label.

```tsx
// ❌ frozen at first render
<Select selectedValue={value} initialLabel={label} />

// ✅ derive the trigger label from state every render (or use a Menu with a render-prop trigger)
<Select selectedValue={value}>
  <SelectTrigger>
    <SelectInput value={options.find(o => o.value === value)?.label} />
  </SelectTrigger>
</Select>
```

## 8. Custom fontFamily on a native TextInput crashes Android

Any custom `fontFamily` (e.g. `font-mono`) on a native `TextInput`/`InputField` throws
`IllegalArgumentException` on Android `EditText`. Never set fontFamily on inputs.

```tsx
// ❌ crashes on Android
<InputField className="font-mono" />

// ✅ get a "code" look with weight + tracking instead
<InputField className="font-semibold tracking-wider" />
```

## 8a. Gluestack `MenuItem` has no hover cursor on web

The base `menuItemStyle` tva in `packages/components/src/menu/index.tsx` only sets
`data-[focus-visible=true]:web:cursor-pointer`. So mousing over a dropdown row keeps the
default **arrow** cursor and the hover tint reads as non-interactive ("dropdown feels dead
on web, fine on mobile").

```tsx
// ❌ default arrow cursor + no hover feedback on web
<MenuItem className="px-3 py-2">…</MenuItem>

// ✅ add pointer + explicit hover bg to the custom MenuItem
<MenuItem className="px-3 py-2 web:cursor-pointer transition-colors duration-fast
  hover:bg-surface-sunken data-[hover=true]:bg-surface-sunken">
  <MenuItemLabel>…</MenuItemLabel>
</MenuItem>

// ✅ also cue the custom Pressable that backs a Menu `trigger`
<Pressable className="web:cursor-pointer hover:border-outline-300 …">…</Pressable>
```

Real fix landed in `packages/ui/src/screens/private/calendar/components/CalendarHeader.tsx`
(View dropdown) and `CalendarSourceSelector.tsx` (Calendar dropdown).

## 8b. Gluestack `Link` can't be nested inline inside `<Text>`

`Link` is Pressable-based (`packages/components/src/link/index.tsx`:
`Root: withStyleContext(Pressable)`). React Native only allows `<Text>` children inside
`<Text>` for inline text flow, so a Pressable-based `Link` breaks inline layout.

```tsx
// ❌ Pressable-based Link breaks inline flow inside a sentence
<Text>By continuing you agree to our <Link href="/terms"><LinkText>Terms</LinkText></Link>.</Text>

// ✅ nested <Text onPress> is inline-safe on RN AND react-native-web
<Text>
  By continuing you agree to our{" "}
  <Text onPress={openTerms} accessibilityRole="link" className="text-content-link underline">
    Terms of Service
  </Text>.
</Text>
```

## 8c. Inline-link + i18n (translatable links in a sentence)

Keep the sentence as ONE translatable string; give each link **label** its own i18n key
(e.g. `auth:legal.termsOfService`, `auth:legal.privacyPolicy`, added to en + es). At render,
SPLIT the sentence on the label substrings — order-independent, so Spanish word order still
links correctly. Canonical implementation: `packages/ui/src/screens/auth/LegalNotice.tsx`
(used in Login, Signup, InviteLanding).

```tsx
// splitByLabels: break the sentence around each label, render labels as inline link Text
function splitByLabels(sentence: string, links: { label: string; onPress: () => void }[]) {
  // build a regex from the (escaped) labels, split so labels become their own tokens
  const pattern = new RegExp(`(${links.map((l) => escapeRegExp(l.label)).join("|")})`);
  return sentence.split(pattern).map((part, i) => {
    const link = links.find((l) => l.label === part);
    return link ? (
      <Text
        key={i}
        onPress={link.onPress}
        accessibilityRole="link"
        className="text-content-link underline"
      >
        {part}
      </Text>
    ) : (
      <Text key={i}>{part}</Text>
    );
  });
}
```

## 8d. Cross-platform external link open

Open legal/marketing URLs without losing an in-progress signup/login flow.

```tsx
// ✅ web: new tab so the current form isn't lost; native: Linking.openURL with absolute URL
function openExternal(path: string) {
  if (Platform.OS === "web") {
    const origin = window.location?.origin || FALLBACK_ORIGIN;
    window.open(`${origin}${path}`, "_blank", "noopener,noreferrer");
  } else {
    Linking.openURL(`${FALLBACK_ORIGIN}${path}`);
  }
}
```

## 8e. `jsxImportSource: "nativewind"` drags RNW into a static export

The shared base tsconfig `@app/typescript-config/nextjs.json` sets
`jsxImportSource: "nativewind"`. That routes **every** `.tsx` JSX call through
`react-native-css-interop`, which imports `react-native-web` — even in a file that never
touches an RN component. Fine for `apps/web` (it's RNW anyway), but **fatal for a static
marketing export**: the build breaks on `react-native/index.js` flow syntax, and RNW bloats
a site that should ship zero of it.

```jsonc
// apps/marketing/tsconfig.json — override back to the React runtime
{
  "extends": "@app/typescript-config/nextjs.json",
  "compilerOptions": {
    "jsxImportSource": "react", // ← makes a react-native-web-FREE build possible
  },
}
```

This single override is what lets `apps/marketing` (`output: "export"`) be truly RNW-free.
Pair it with NOT importing `@app/ui`/`@app/components` and a `transpilePackages` list of only
light packages. See the `nextjs-rnw-web-performance` skill for why marketing must be RNW-free.

## 9. Sticky sidebar breaks + SSR width flash

`position: sticky` breaks when an **ancestor** has `overflow-x-hidden` (it forces
`overflow-y:auto`, turning that ancestor into a non-scrolling scroll container).

```tsx
// ✅ don't clip horizontally on the shell; contain it on the inner <main>, and self-start the sticky child
<Box className="flex-1 flex-row">
  <Sidebar className="self-start sticky top-0" />
  <main className="min-w-0 overflow-x-hidden">{children}</main>
</Box>
```

Also: `useWindowDimensions()` returns **width 0 on SSR / first paint**. Do NOT JS-gate
responsive layout on width — it causes a hydration flash. Drive layout with CSS `lg:`
breakpoints for a deterministic first paint:

```tsx
// ❌ hydration flash — width is 0 on the server
const { width } = useWindowDimensions();
return width >= 1024 ? <Desktop /> : <Mobile />;

// ✅ deterministic — both render, CSS shows the right one
<Box className="hidden lg:flex"><Desktop /></Box>
<Box className="lg:hidden"><Mobile /></Box>
```

## 9. `SafeAreaProvider` renders `null` on the server → empty SSR body (kills SEO)

The single worst react-native-web + Next.js SSR trap. `SafeAreaProvider` (from
`react-native-safe-area-context`, usually in the shared root `providers.tsx`) renders
**`null` on the server** until it can measure window insets in the browser. Because it
wraps the whole app, it **swallows the entire `<body>` from the server HTML** — the
prerendered `<body>` is empty (just `__next_f` flight scripts), so a no-JS crawler
(Bing, social/link scrapers, LLM bots, and Google's first indexing wave) sees NO copy
and NO `<h1>`. `<head>` metadata/JSON-LD still render (Next metadata API), which masks
the problem — the page "looks" indexed but the body isn't crawlable.

**How to detect:** `curl -A Googlebot https://site/ | grep -c '<h1'` → 0, and stripping
`<script>`/`<template>` from `<body>` leaves ~0 chars of text. All the copy is inside
`self.__next_f.push([1,"..."])` scripts.

**Fix — seed `initialMetrics` so it renders children synchronously during SSR:**

```tsx
// apps/web/src/app/providers.tsx
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
// initialWindowMetrics is null on web → provide a zero-inset frame so SSR renders now
const SSR_METRICS = initialWindowMetrics ?? {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
<SafeAreaProvider initialMetrics={SSR_METRICS}>{children}</SafeAreaProvider>;
```

This one change un-blanks EVERY route's body server-side (verified: home `<body>` went
0 → 5,709 chars + `<h1>`=1). On web the insets are 0 anyway, so there's no layout cost.

**Second-order gotcha it exposes:** once RNW actually renders on the server, any provider
you deduped **client-only** breaks in SSR. Here the webpack single-instance alias for
`@tanstack/react-query` was gated `if (!isServer)`, so SSR got two QueryClients →
"No QueryClient set". Dedupe on the server too:

```ts
// next.config.ts — apply the react-query single-instance alias for BOTH server and client
config.resolve.alias["@tanstack/react-query"] = require.resolve("@tanstack/react-query");
```
