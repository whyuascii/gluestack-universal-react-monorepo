import type { Metadata } from "next";
import {
  CtaBanner,
  MarketingButton,
  MarketingCard,
  MarketingContainer,
  MarketingSection,
  SectionEyebrow,
} from "@/components/marketing";
import { Layers, Shield, Zap } from "@/components/marketing/icons";
import { siteConfig } from "@/config/site";

/**
 * Landing page — hero + features teaser + closing CTA.
 * TODO: replace all placeholder copy and the three feature cards with your
 * product's real value propositions.
 */

export const metadata: Metadata = {
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  description: siteConfig.description,
};

const FEATURES = [
  {
    icon: Zap,
    title: "Fast by default",
    // TODO: replace with a real feature benefit.
    body: "Describe a core benefit here. Lead with the outcome your customer cares about, not the mechanism.",
  },
  {
    icon: Layers,
    title: "Built to scale",
    body: "Describe a second benefit. Keep it concrete and specific to how people actually use the product.",
  },
  {
    icon: Shield,
    title: "Secure and private",
    body: "Describe a third benefit. Trust and reliability belong on the landing page — say why you're dependable.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative w-full overflow-hidden bg-primary-700 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 px-6 pb-24 pt-28 md:pb-32 md:pt-36">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(60% 50% at 50% 0%, rgba(217,119,6,0.18), transparent 70%)",
          }}
        />
        <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="mb-6 flex items-center gap-2">
            <span className="h-px w-8 bg-accent-400" aria-hidden />
            <span className="text-xs font-semibold uppercase tracking-widest text-accent-400">
              {/* TODO: replace with a short positioning line. */}
              {siteConfig.tagline}
            </span>
            <span className="h-px w-8 bg-accent-400" aria-hidden />
          </div>
          <h1 className="mb-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-content-inverse sm:text-6xl">
            {/* TODO: replace with your headline. */}
            The headline that sells {siteConfig.name}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-content-inverse/75">
            {/* TODO: replace with your subheadline. */}
            {siteConfig.description}
          </p>
          <div className="mt-9 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-center">
            <MarketingButton href="/signup" variant="primary" withArrow>
              Get started
            </MarketingButton>
            <MarketingButton href="/features" variant="outlineInverse">
              See features
            </MarketingButton>
          </div>
        </div>
      </section>

      {/* Features teaser */}
      <MarketingSection bg="canvas">
        <MarketingContainer width="6xl">
          <div className="mb-14 flex flex-col items-center text-center">
            <SectionEyebrow label="Why teams choose us" align="center" />
            <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight text-content-emphasis sm:text-4xl">
              {/* TODO: replace with your section heading. */}
              Everything you need, nothing you don&apos;t
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <MarketingCard key={title}>
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                  <Icon size={22} />
                </span>
                <h3 className="mb-2 font-display text-lg font-bold text-content-emphasis">
                  {title}
                </h3>
                <p className="leading-relaxed text-content-muted">{body}</p>
              </MarketingCard>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <MarketingButton href="/features" variant="outlineNeutral" withArrow>
              Explore all features
            </MarketingButton>
          </div>
        </MarketingContainer>
      </MarketingSection>

      {/* Closing CTA */}
      <MarketingSection bg="surface">
        <MarketingContainer width="6xl">
          <CtaBanner
            eyebrow="Ready when you are"
            headline={`Start using ${siteConfig.name} today`}
            subheading="TODO: reinforce the value and remove friction. Tell them exactly what happens next."
            primaryCta={{ href: "/signup", label: "Get started" }}
            secondaryCta={{ href: "/pricing", label: "View pricing" }}
          />
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
