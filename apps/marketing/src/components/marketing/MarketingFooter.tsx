/**
 * MarketingFooter — native, server-rendered footer for the public pages.
 *
 * Server component: every link column + the legal line ship in the HTML. Only
 * the "Cookie Settings" trigger is a client island (<CookieSettingsButton/>).
 *
 * TODO: replace the placeholder tagline, logo, email, and social links.
 */

import Link from "next/link";
import * as React from "react";
import { footerLinks, siteConfig } from "@/config/site";
import { getMarketingT } from "@/lib/marketing-i18n";
import { CookieSettingsButton } from "./CookieSettingsButton";

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-content-inverse">
      <span aria-hidden className="h-3.5 w-1 rounded-full bg-accent-500" />
      {children}
    </h2>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm text-white/70 transition-colors hover:text-accent-500">
      {children}
    </Link>
  );
}

export function MarketingFooter() {
  const t = getMarketingT();
  const year = new Date().getFullYear();

  return (
    <footer
      aria-label={t("aria.siteFooter", "Site footer")}
      className="relative overflow-hidden bg-primary-900 text-content-inverse"
    >
      {/* Accent top hairline */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent-600 via-accent-500 to-accent-600"
      />

      <div className="relative mx-auto w-full max-w-7xl px-6 py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <span
                aria-hidden
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-600 font-display text-lg font-bold text-content-inverse"
              >
                {siteConfig.shortName.charAt(0)}
              </span>
              <span className="font-display text-2xl font-bold tracking-tight text-content-inverse">
                {siteConfig.name}
              </span>
            </div>
            {/* TODO: replace with your real footer tagline. */}
            <p className="max-w-sm text-sm leading-relaxed text-white/80">{siteConfig.tagline}.</p>
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="mt-3 inline-block text-sm text-white/80 transition-colors hover:text-accent-500"
            >
              {siteConfig.supportEmail}
            </a>
          </div>

          {/* Product */}
          <div className="flex flex-col gap-3">
            <FooterHeading>{t("footer.product", "Product")}</FooterHeading>
            {footerLinks.product.map((l) => (
              <FooterLink key={l.href} href={l.href}>
                {l.label}
              </FooterLink>
            ))}
          </div>

          {/* Company */}
          <div className="flex flex-col gap-3">
            <FooterHeading>{t("footer.company", "Company")}</FooterHeading>
            {footerLinks.company.map((l) => (
              <FooterLink key={l.href} href={l.href}>
                {l.label}
              </FooterLink>
            ))}
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-3">
            <FooterHeading>{t("footer.legal", "Legal")}</FooterHeading>
            {footerLinks.legal.map((l) => (
              <FooterLink key={l.href} href={l.href}>
                {l.label}
              </FooterLink>
            ))}
            <CookieSettingsButton label={t("footer.cookieSettings", "Cookie Settings")} />
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <p className="text-sm text-white/60">
            © {year} {siteConfig.legalEntity}. {t("footer.rights", "All rights reserved.")}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default MarketingFooter;
