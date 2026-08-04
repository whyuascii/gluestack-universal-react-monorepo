"use client";

/**
 * Marketing 500 — plain HTML/Tailwind error boundary. Client component so it can
 * expose `reset()` for an in-place retry. Static-export-safe: no server-only
 * APIs, no heavy providers.
 */

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Home } from "@/components/marketing/icons";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Marketing error boundary:", error);
  }, [error]);

  return (
    <div className="flex w-full flex-1 items-center justify-center bg-surface-canvas px-6 py-16 sm:py-24">
      <div className="flex w-full max-w-xl flex-col items-center gap-8">
        <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-3xl border border-outline-100 bg-surface shadow-md">
          <svg
            viewBox="0 0 24 24"
            className="h-20 w-20 text-accent-500"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-3">
          <h1 className="text-center font-display text-2xl font-bold text-content-emphasis sm:text-3xl">
            Something went wrong
          </h1>
          <p className="max-w-md text-center text-base text-content-muted">
            A problem stopped this page from loading. Try again, and if it keeps happening let us
            know.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-content-muted/70">Reference: {error.digest}</p>
          ) : null}
        </div>

        <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-accent-600 px-6 py-3 font-semibold text-content-inverse transition-colors duration-fast hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 sm:w-auto"
          >
            Try again
          </button>
          <Link
            href="/"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-outline-200 bg-surface px-6 py-3 font-semibold text-content-emphasis no-underline transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 sm:w-auto"
          >
            <Home size={18} />
            Back to home
          </Link>
          <a
            href="/contact"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold text-content-link no-underline transition-colors duration-fast hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2 sm:w-auto"
          >
            Contact support
            <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </div>
  );
}
