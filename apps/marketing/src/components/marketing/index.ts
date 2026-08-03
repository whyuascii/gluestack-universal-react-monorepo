/**
 * Native marketing foundation — server-rendered building blocks for the public
 * (marketing) pages. Plain HTML + Tailwind + design-system tokens, no
 * react-native-web.
 */

export * from "./primitives";
export { MarketingNavbar } from "./MarketingNavbar";
export { MarketingFooter } from "./MarketingFooter";
export { MobileNav, type NavLink } from "./MobileNav";
export { CookieSettingsButton } from "./CookieSettingsButton";
export * as MarketingIcons from "./icons";

// Page building blocks
export { PageHero } from "./pages/PageHero";
export { CtaBanner } from "./pages/CtaBanner";
export { FaqAccordion, type FaqCategory, type FaqItem } from "./pages/FaqAccordion";
export { LegalDoc } from "./pages/LegalDoc";
