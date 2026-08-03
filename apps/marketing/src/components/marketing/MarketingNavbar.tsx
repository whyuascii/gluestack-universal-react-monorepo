/**
 * MarketingNavbar — native, server-rendered top nav for the public pages.
 *
 * Server component: logo, desktop links, and auth buttons ship in the initial
 * HTML. Only the mobile hamburger sheet is a client island (<MobileNav/>). The
 * whole bar is crawlable and needs no hydration to be visible.
 *
 * TODO: replace the inline SVG logo mark + wordmark with your product's real logo.
 */

import Link from "next/link";
import * as React from "react";
import { siteConfig } from "@/config/site";
import { appHref } from "@/lib/links";
import { getMarketingT } from "@/lib/marketing-i18n";
import { MobileNav, type NavLink } from "./MobileNav";

// Placeholder logo mark. TODO: swap for your real logo (inline SVG or <img>).
function LogoMark() {
  return (
    <span
      aria-hidden
      className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-600 font-display text-lg font-bold text-content-inverse"
    >
      {siteConfig.shortName.charAt(0)}
    </span>
  );
}

export function MarketingNavbar() {
  const t = getMarketingT();

  const links: NavLink[] = [
    { label: t("nav.home", "Home"), href: "/" },
    { label: t("nav.features", "Features"), href: "/features" },
    { label: t("nav.pricing", "Pricing"), href: "/pricing" },
    { label: t("nav.faq", "FAQ"), href: "/faq" },
    { label: t("nav.about", "About"), href: "/about" },
    { label: t("nav.contact", "Contact"), href: "/contact" },
  ];

  return (
    <nav
      className="sticky top-0 z-50 border-b border-outline-100 bg-surface/95 text-content shadow-sm backdrop-blur-md"
      aria-label={t("aria.mainNavigation", "Main navigation")}
    >
      {/* Skip link — first focusable element */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[100] focus:rounded-lg focus:bg-accent-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-content-inverse"
      >
        {t("nav.skipToContent", "Skip to main content")}
      </a>

      <div className="relative mx-auto flex min-h-[68px] max-w-7xl items-center justify-between px-6">
        {/* Logo + brand */}
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-3 rounded-xl transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
          aria-label={t("nav.goHome", "Go to homepage")}
        >
          <LogoMark />
          <span className="font-display text-2xl font-bold tracking-tight text-content-emphasis">
            {siteConfig.name}
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-[44px] items-center text-sm font-medium text-content transition-colors hover:text-accent-500"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Desktop auth */}
        <div className="hidden items-center gap-4 md:flex">
          <Link
            href={appHref("/login")}
            className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-content transition-colors hover:text-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
          >
            {t("nav.login", "Log In")}
          </Link>
          <Link
            href={appHref("/signup")}
            className="flex min-h-[44px] items-center rounded-xl bg-accent-600 px-5 text-sm font-semibold text-content-inverse shadow-md transition-colors hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40"
          >
            {t("nav.getStarted", "Get Started")}
          </Link>
        </div>

        {/* Mobile hamburger island */}
        <MobileNav
          links={links}
          loginHref={appHref("/login")}
          loginLabel={t("nav.login", "Log In")}
          signupHref={appHref("/signup")}
          signupLabel={t("nav.getStarted", "Get Started")}
          openLabel={t("nav.openMenu", "Open menu")}
          closeLabel={t("nav.closeMenu", "Close menu")}
        />
      </div>
    </nav>
  );
}

export default MarketingNavbar;
