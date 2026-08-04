/**
 * LegalDoc — native, server-rendered legal document.
 *
 * Renders a legal doc (Privacy/Terms/Cookies) from its `{ id, title, content }`
 * section array as real HTML: a single <h1>, a jump-link table of contents, then
 * numbered sections each with an <h2> and prose paragraphs. The full text ships
 * in the initial HTML for crawlers.
 *
 * Multi-paragraph section bodies use "\n\n" in the source copy; we split so each
 * paragraph is a real <p>.
 */

import * as React from "react";
import { SectionEyebrow } from "@/components/marketing";
import type { LegalSection } from "./legal-sections";

function Paragraphs({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  return (
    <>
      {blocks.map((block, i) => (
        <p
          key={i}
          className="max-w-[68ch] whitespace-pre-line leading-relaxed text-content [&:not(:first-child)]:mt-4"
        >
          {block}
        </p>
      ))}
    </>
  );
}

export function LegalDoc({
  title,
  lastUpdated,
  sections,
  tocLabel = "Table of contents",
  children,
}: {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
  tocLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20 sm:px-6 sm:py-24">
      {/* Header */}
      <div className="mb-12 flex flex-col items-center text-center sm:mb-16">
        <SectionEyebrow label="Legal" align="center" />
        <h1 className="mb-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-content-emphasis sm:text-4xl">
          {title}
        </h1>
        {lastUpdated ? (
          <p className="text-sm tabular-nums text-content-muted">{lastUpdated}</p>
        ) : null}
      </div>

      {/* Placeholder notice — remove once real legal copy is in place. */}
      <div className="mb-12 rounded-2xl border border-warning-300 bg-warning-50 px-5 py-4 text-sm text-warning-800">
        TODO: This is a generic placeholder document, not legal advice. Replace it with your own
        lawyer-reviewed policy before launch.
      </div>

      {sections.length === 0 ? (
        <div className="rounded-2xl border border-outline-100 bg-surface px-6 py-12 text-center shadow-md">
          <p className="text-sm text-content-muted">
            This document is being updated. Please check back soon.
          </p>
        </div>
      ) : (
        <>
          {/* Table of contents */}
          <nav
            aria-label={tocLabel}
            className="mb-12 overflow-hidden rounded-2xl border border-outline-100 bg-surface shadow-md sm:mb-16"
          >
            <div className="border-b border-outline-100 bg-surface-canvas px-6 py-4">
              <p className="text-xs font-bold uppercase tracking-widest text-content-muted">
                {tocLabel}
              </p>
            </div>
            <ol className="px-4 py-3 sm:px-6">
              {sections.map((section, i) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-mx-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-content transition-colors hover:bg-surface-canvas hover:text-accent-600"
                  >
                    <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-content-muted">
                      {i + 1}.
                    </span>
                    <span className="leading-snug">{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* Sections */}
          <div className="flex flex-col gap-12">
            {sections.map((section, i) => (
              <section
                key={section.id}
                id={section.id}
                className={`scroll-mt-24 ${i > 0 ? "border-t border-outline-100 pt-12" : ""}`}
              >
                <div className="mb-4 flex flex-row items-center gap-3">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold tabular-nums text-primary-700">
                    {i + 1}
                  </span>
                  <h2 className="font-display text-xl font-bold tracking-tight text-content-emphasis">
                    {section.title}
                  </h2>
                </div>
                <div className="pl-11">
                  <Paragraphs content={section.content} />
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {children}
    </div>
  );
}
