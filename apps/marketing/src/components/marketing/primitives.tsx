/**
 * Native marketing primitives — server components (no "use client").
 *
 * Plain semantic HTML + Tailwind, styled with the shared design-system semantic
 * tokens (bg-surface, text-content-emphasis, accent-*, secondary-*, outline-*).
 * No react-native-web, no @app/components — everything here server-renders into
 * the initial HTML so crawlers see the copy and headings.
 */

import Link from "next/link";
import * as React from "react";
import { appHref } from "@/lib/links";
import { ArrowRight, Check } from "./icons";

// ─── Layout ──────────────────────────────────────────────────────────────────

export function MarketingContainer({
  children,
  className = "",
  width = "6xl",
}: {
  children: React.ReactNode;
  className?: string;
  width?: "xl" | "2xl" | "5xl" | "6xl" | "7xl";
}) {
  const max = {
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "5xl": "max-w-5xl",
    "6xl": "max-w-6xl",
    "7xl": "max-w-7xl",
  }[width];
  return <div className={`mx-auto w-full ${max} px-6 ${className}`}>{children}</div>;
}

type SectionBg = "canvas" | "surface" | "sunken";

export function MarketingSection({
  children,
  bg = "canvas",
  className = "",
  as: Tag = "section",
  ...rest
}: {
  children: React.ReactNode;
  bg?: SectionBg;
  className?: string;
  as?: "section" | "div";
} & React.HTMLAttributes<HTMLElement>) {
  const bgClass = {
    canvas: "bg-surface-canvas",
    surface: "bg-surface",
    sunken: "bg-surface-sunken",
  }[bg];
  return (
    <Tag className={`px-6 py-20 md:py-28 ${bgClass} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// ─── Eyebrow ─────────────────────────────────────────────────────────────────

export function SectionEyebrow({
  label,
  tone = "accent",
  align = "start",
}: {
  label: string;
  tone?: "accent" | "secondary";
  align?: "start" | "center";
}) {
  const text = tone === "secondary" ? "text-secondary-600" : "text-accent-600";
  const rule = tone === "secondary" ? "bg-secondary-500" : "bg-accent-500";
  return (
    <div
      className={`mb-4 flex flex-row items-center gap-2 ${align === "center" ? "justify-center" : ""}`}
    >
      <span className={`h-px w-8 ${rule}`} aria-hidden />
      <span className={`text-xs font-semibold uppercase tracking-widest ${text}`}>{label}</span>
      {align === "center" ? <span className={`h-px w-8 ${rule}`} aria-hidden /> : null}
    </div>
  );
}

// ─── Button / link ───────────────────────────────────────────────────────────

type ButtonVariant =
  | "primary" // accent solid — the main CTA
  | "secondarySolid" // secondary solid
  | "outlineInverse" // ghost on a dark panel
  | "outlineNeutral"; // neutral outline on light

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent-600 text-content-inverse shadow-md hover:bg-accent-700",
  secondarySolid: "bg-secondary-600 text-content-inverse hover:bg-secondary-700",
  outlineInverse:
    "border border-content-inverse/30 text-content-inverse hover:bg-content-inverse/10",
  outlineNeutral: "border border-outline-200 bg-surface text-content-emphasis hover:bg-primary-50",
};

export function MarketingButton({
  href,
  children,
  variant = "primary",
  withArrow = false,
  fullWidth = false,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  withArrow?: boolean;
  fullWidth?: boolean;
  className?: string;
}) {
  const base =
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-8 text-base font-semibold transition-all duration-fast ease-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40";
  return (
    <Link
      href={appHref(href)}
      className={`${base} ${VARIANTS[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
    >
      {children}
      {withArrow ? <ArrowRight size={18} /> : null}
    </Link>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

export function MarketingCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col rounded-2xl border border-outline-100 bg-surface p-8 shadow-md transition-all duration-normal ease-smooth hover:shadow-lg ${className}`}
    >
      {children}
    </div>
  );
}

// ─── Bulleted feature list ───────────────────────────────────────────────────

export function CheckList({
  items,
  tone = "accent",
  className = "",
}: {
  items: string[];
  tone?: "accent" | "secondary";
  className?: string;
}) {
  const tick = tone === "secondary" ? "text-secondary-600" : "text-accent-500";
  return (
    <ul className={`flex flex-col gap-3 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex flex-row items-start gap-3">
          <Check className={`mt-0.5 shrink-0 ${tick}`} size={17} />
          <span className="flex-1 leading-relaxed text-content">{item}</span>
        </li>
      ))}
    </ul>
  );
}
