import type { Metadata } from "next";
import {
  CheckList,
  CtaBanner,
  MarketingButton,
  MarketingContainer,
  MarketingSection,
  PageHero,
} from "@/components/marketing";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Simple, transparent pricing for ${siteConfig.name}.`,
};

// TODO: replace with your real plans, prices, and feature lists.
// Note: the plans are ordered so a higher tier anchors the one beside it.
const PLANS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    blurb: "Everything you need to get started.",
    features: ["Core features", "Single user", "Community support"],
    cta: { href: "/signup", label: "Start free" },
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$12",
    cadence: "per user / month",
    blurb: "For growing teams that need more.",
    features: [
      "Everything in Free",
      "Unlimited projects",
      "Priority support",
      "Advanced analytics",
    ],
    cta: { href: "/signup", label: "Start Pro" },
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    cadence: "contact us",
    blurb: "For organizations with advanced needs.",
    features: ["Everything in Pro", "SSO & SAML", "Dedicated support", "Custom contracts"],
    cta: { href: "/contact", label: "Contact sales" },
    highlighted: false,
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title="Simple, transparent pricing"
        subtitle="TODO: state your pricing promise. Anchor the paid tiers against the value delivered, not just the number."
        trustItems={["No hidden fees", "Cancel anytime", "Free plan available"]}
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="6xl">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border bg-surface p-8 shadow-md ${
                  plan.highlighted
                    ? "border-accent-300 ring-2 ring-accent-500/30"
                    : "border-outline-100"
                }`}
              >
                {plan.highlighted ? (
                  <span className="mb-4 inline-flex w-fit items-center rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent-700">
                    Most popular
                  </span>
                ) : null}
                <h2 className="font-display text-xl font-bold text-content-emphasis">
                  {plan.name}
                </h2>
                <p className="mt-1 text-sm text-content-muted">{plan.blurb}</p>
                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-extrabold text-content-emphasis">
                    {plan.price}
                  </span>
                  <span className="text-sm text-content-muted">{plan.cadence}</span>
                </div>
                <CheckList items={plan.features} className="mt-6" />
                <div className="mt-8">
                  <MarketingButton
                    href={plan.cta.href}
                    variant={plan.highlighted ? "primary" : "outlineNeutral"}
                    fullWidth
                  >
                    {plan.cta.label}
                  </MarketingButton>
                </div>
              </div>
            ))}
          </div>
        </MarketingContainer>
      </MarketingSection>

      <MarketingSection bg="surface">
        <MarketingContainer width="6xl">
          <CtaBanner
            headline="Still deciding?"
            subheading="TODO: address the top objection and offer an easy next step."
            primaryCta={{ href: "/signup", label: "Start free" }}
            secondaryCta={{ href: "/faq", label: "Read the FAQ" }}
          />
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
