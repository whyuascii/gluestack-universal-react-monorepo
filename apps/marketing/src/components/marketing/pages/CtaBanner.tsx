/**
 * CtaBanner — native server-rendered CTA panel used to close inner marketing
 * pages. The headline renders as an <h2> so it slots cleanly under a page's
 * single <h1>.
 */

import * as React from "react";
import { MarketingButton } from "@/components/marketing";

export function CtaBanner({
  eyebrow,
  headline,
  subheading,
  primaryCta,
  secondaryCta,
}: {
  eyebrow?: string;
  headline: string;
  subheading: string;
  primaryCta: { href: string; label: string };
  secondaryCta?: { href: string; label: string };
}) {
  return (
    <div className="relative w-full overflow-hidden rounded-3xl bg-primary-700 bg-gradient-to-br from-primary-600 to-primary-900 px-6 py-16 text-center shadow-xl md:px-8 md:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
      />
      <div className="relative z-10 mx-auto max-w-2xl">
        <div className="mb-6 flex flex-row items-center justify-center gap-2">
          <span className="h-px w-8 bg-content-inverse/30" aria-hidden />
          <span className="text-xs font-semibold uppercase tracking-widest text-content-inverse/70">
            {eyebrow ?? "Ready when you are"}
          </span>
          <span className="h-px w-8 bg-content-inverse/30" aria-hidden />
        </div>
        <h2 className="mb-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-content-inverse">
          {headline}
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-content-inverse/75">
          {subheading}
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <MarketingButton href={primaryCta.href} variant="primary" className="px-10">
            {primaryCta.label}
          </MarketingButton>
          {secondaryCta ? (
            <MarketingButton href={secondaryCta.href} variant="outlineInverse" className="px-10">
              {secondaryCta.label}
            </MarketingButton>
          ) : null}
        </div>
      </div>
    </div>
  );
}
