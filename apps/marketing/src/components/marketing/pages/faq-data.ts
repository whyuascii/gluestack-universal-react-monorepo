/**
 * FAQ content for the marketing site.
 *
 * Self-contained generic placeholder Q&A. TODO: replace with your product's real
 * questions and answers (and, if you localize, move this into an @app/i18n
 * namespace and read it through getMarketingT).
 */

import type { FaqCategory } from "./FaqAccordion";

export function getFaqCategories(): FaqCategory[] {
  return [
    {
      key: "gettingStarted",
      title: "Getting started",
      items: [
        {
          question: "What is Acme?",
          answer:
            "TODO: describe your product in one or two sentences — what it does and who it is for.",
        },
        {
          question: "How do I sign up?",
          answer:
            "Create an account from the Get Started button in the top navigation. TODO: mention any onboarding specifics.",
        },
        {
          question: "Is there a free plan?",
          answer:
            "TODO: state whether you offer a free tier or trial, and what it includes. See the Pricing page for details.",
        },
      ],
    },
    {
      key: "billing",
      title: "Plans & billing",
      items: [
        {
          question: "Can I change plans later?",
          answer:
            "TODO: explain how upgrades/downgrades work and when changes take effect. Yes, plans can be changed at any time.",
        },
        {
          question: "How does billing work?",
          answer:
            "TODO: describe billing cadence (monthly/annual), accepted payment methods, and refund policy.",
        },
      ],
    },
    {
      key: "privacy",
      title: "Privacy & data",
      items: [
        {
          question: "How is my data handled?",
          answer:
            "TODO: summarize your data-handling approach and link to your Privacy Policy. See /privacy for the full policy.",
        },
        {
          question: "Can I export or delete my data?",
          answer: "TODO: explain how users can export or delete their data and who to contact.",
        },
      ],
    },
  ];
}
