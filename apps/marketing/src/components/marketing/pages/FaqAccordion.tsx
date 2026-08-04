/**
 * FaqAccordion — native, server-rendered FAQ list.
 *
 * Uses the platform <details>/<summary> element so questions expand/collapse
 * with zero client JS while the question (<h3>) and answer prose both ship in
 * the SSR HTML for crawlers and AI answer engines. Grouped by category, each
 * category headed by an <h2>.
 */

import * as React from "react";
import { ChevronDown } from "@/components/marketing/icons";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqCategory {
  key: string;
  title: string;
  items: FaqItem[];
}

export function FaqAccordion({ categories }: { categories: FaqCategory[] }) {
  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {categories.map((category) => (
        <section key={category.key}>
          <div className="mb-6 flex flex-row items-center gap-3">
            <span className="h-6 w-1 rounded-full bg-accent-500" aria-hidden />
            <h2 className="font-display text-xl font-bold tracking-tight text-content-emphasis">
              {category.title}
            </h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-outline-100 bg-surface px-5 shadow-md sm:px-6">
            {category.items.map((item, idx) => (
              <details
                key={idx}
                className="group border-b border-outline-100 last:border-b-0 [&_svg]:open:rotate-180"
              >
                <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
                  <h3 className="flex-1 text-base font-bold leading-snug text-content-emphasis">
                    {item.question}
                  </h3>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-outline-200 bg-surface text-content-muted transition-colors group-open:border-accent-200 group-open:bg-accent-50 group-open:text-accent-500">
                    <ChevronDown size={16} className="transition-transform duration-300" />
                  </span>
                </summary>
                <div className="pb-5">
                  <p className="max-w-2xl leading-relaxed text-content">{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
