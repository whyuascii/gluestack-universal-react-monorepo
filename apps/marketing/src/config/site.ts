/**
 * Central site configuration — the single source of truth for the marketing
 * site's brand, URLs, and navigation.
 *
 * TODO: replace every placeholder value below with your product's real name,
 * domain, description, and support address before launch. Environment variables
 * (baked in at build time for a static export) override the defaults.
 */

export const siteConfig = {
  // TODO: replace with your product name.
  name: process.env.NEXT_PUBLIC_SITE_NAME || "Acme",
  shortName: process.env.NEXT_PUBLIC_SITE_SHORT_NAME || "Acme",
  // TODO: replace with your product's one-line description.
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "A short, benefit-led description of your product goes here. Say what it does and who it is for in one clear sentence.",
  // TODO: replace with your product's tagline.
  tagline: process.env.NEXT_PUBLIC_SITE_TAGLINE || "Your product tagline goes here",
  // TODO: replace with your public marketing URL.
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://example.com",
  locale: "en_US",
  // TODO: replace with your support/contact email.
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "hello@example.com",
  // TODO: replace with the legal entity that operates the product (JSON-LD).
  legalEntity: process.env.NEXT_PUBLIC_SITE_LEGAL_ENTITY || "Your Company, Inc.",
} as const;

export interface NavLink {
  label: string;
  href: string;
}

/** Primary marketing navigation (same-origin marketing pages). */
export const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** Grouped footer link columns. */
export const footerLinks = {
  product: [
    { label: "Features", href: "/features" },
    { label: "Pricing", href: "/pricing" },
    { label: "Download", href: "/download" },
  ],
  company: [
    { label: "About", href: "/about" },
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Cookies", href: "/cookies" },
  ],
} as const;
