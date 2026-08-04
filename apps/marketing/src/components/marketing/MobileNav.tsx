"use client";

/**
 * MobileNav — the marketing navbar's hamburger + slide-down sheet.
 *
 * This is the ONLY interactive island in the navbar. The rest of the bar (logo,
 * desktop links, auth buttons) is server-rendered plain HTML, so the copy and
 * links still ship in the initial HTML for crawlers.
 */

import Link from "next/link";
import * as React from "react";
import { Menu, X } from "./icons";

export interface NavLink {
  label: string;
  href: string;
}

export function MobileNav({
  links,
  loginHref,
  loginLabel,
  signupHref,
  signupLabel,
  openLabel,
  closeLabel,
}: {
  links: NavLink[];
  loginHref: string;
  loginLabel: string;
  signupHref: string;
  signupLabel: string;
  openLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="flex items-center md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-2 text-content-emphasis transition-colors hover:bg-primary-50 hover:text-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
        aria-label={open ? closeLabel : openLabel}
        aria-expanded={open}
        aria-controls="marketing-mobile-menu"
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>

      {open ? (
        <div
          id="marketing-mobile-menu"
          role="menu"
          className="absolute left-0 right-0 top-full border-t border-outline-100 bg-surface px-6 py-6 shadow-lg"
        >
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-content transition-colors hover:bg-primary-50 hover:text-accent-500"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-outline-100 pt-4">
              <Link
                href={loginHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center px-2 text-left text-sm font-semibold text-content transition-colors hover:text-accent-500"
              >
                {loginLabel}
              </Link>
              <Link
                href={signupHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-accent-600 px-5 text-sm font-semibold text-content-inverse shadow-md transition-colors hover:bg-accent-700"
              >
                {signupLabel}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default MobileNav;
