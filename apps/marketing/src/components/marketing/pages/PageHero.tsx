/**
 * PageHero — native server-rendered dark hero for inner marketing pages
 * (About, FAQ, Download, …). A primary-tinted gradient panel with an accent
 * glow, centered eyebrow + <h1> + subheading, and optional CTAs / trust chips.
 * Plain HTML + design-system tokens — no react-native-web.
 */

import * as React from "react";
import { MarketingButton } from "@/components/marketing";

interface HeroCTA {
  href: string;
  label: string;
  variant?: "primary" | "outlineInverse";
}

export function PageHero({
  eyebrow,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  trustItems,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  primaryCta?: HeroCTA;
  secondaryCta?: HeroCTA;
  trustItems?: string[];
}) {
  return (
    <section className="relative w-full overflow-hidden bg-primary-700 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 px-6 pb-20 pt-28 md:pb-28 md:pt-32">
      {/* Atmosphere: faint grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(120% 90% at 50% 0%, #000 40%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(120% 90% at 50% 0%, #000 40%, transparent 100%)",
        }}
      />
      {/* Atmosphere: warm accent glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(60% 50% at 50% 0%, rgba(217,119,6,0.18), transparent 70%)",
        }}
      />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        {eyebrow ? (
          <div className="mb-6 flex flex-row items-center gap-2">
            <span className="h-px w-8 bg-accent-400" aria-hidden />
            <span className="text-xs font-semibold uppercase tracking-widest text-accent-400">
              {eyebrow}
            </span>
            <span className="h-px w-8 bg-accent-400" aria-hidden />
          </div>
        ) : null}

        <h1 className="mb-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-content-inverse sm:text-5xl">
          {title}
        </h1>

        <p className="max-w-2xl text-lg leading-relaxed text-content-inverse/75">{subtitle}</p>

        {primaryCta || secondaryCta ? (
          <div className="mt-9 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-center">
            {primaryCta ? (
              <MarketingButton href={primaryCta.href} variant={primaryCta.variant ?? "primary"}>
                {primaryCta.label}
              </MarketingButton>
            ) : null}
            {secondaryCta ? (
              <MarketingButton
                href={secondaryCta.href}
                variant={secondaryCta.variant ?? "outlineInverse"}
              >
                {secondaryCta.label}
              </MarketingButton>
            ) : null}
          </div>
        ) : null}

        {trustItems && trustItems.length > 0 ? (
          <div className="mt-8 flex flex-row flex-wrap justify-center gap-x-6 gap-y-2">
            {trustItems.map((item) => (
              <span key={item} className="flex flex-row items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-400" aria-hidden />
                <span className="text-sm text-content-inverse/70">{item}</span>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
