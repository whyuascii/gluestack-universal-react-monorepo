import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Home } from "@/components/marketing/icons";

/**
 * Marketing 404 — plain HTML/Tailwind. Rendered inside the marketing root
 * layout, so the nav + footer wrap it (a lost visitor keeps full navigation).
 */

export const metadata: Metadata = {
  title: "404 — Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="flex w-full flex-1 items-center justify-center bg-surface-canvas px-6 py-16 sm:py-24">
      <div className="flex w-full max-w-xl flex-col items-center gap-8">
        <div className="relative flex w-full items-center justify-center overflow-hidden rounded-3xl border border-outline-100 bg-surface px-6 py-16 shadow-md">
          <span className="font-display text-[6rem] font-black leading-none tracking-tighter text-content-emphasis sm:text-[8rem]">
            404
          </span>
        </div>

        <div className="flex flex-col items-center gap-3">
          <h1 className="text-center font-display text-2xl font-bold text-content-emphasis">
            Page not found
          </h1>
          <p className="max-w-md text-center text-base text-content-muted">
            We couldn&apos;t find the page you&apos;re looking for. Let&apos;s get you back on
            track.
          </p>
        </div>

        <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-6 py-3 font-semibold text-content-inverse no-underline transition-colors duration-fast hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 sm:w-auto"
          >
            <Home size={18} />
            Back to home
          </Link>
          <Link
            href="/contact"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-outline-200 bg-surface px-6 py-3 font-semibold text-content-emphasis no-underline transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 sm:w-auto"
          >
            Contact support
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}
