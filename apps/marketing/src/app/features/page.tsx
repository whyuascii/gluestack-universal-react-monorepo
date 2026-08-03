import type { Metadata } from "next";
import {
  CtaBanner,
  MarketingCard,
  MarketingContainer,
  MarketingSection,
  PageHero,
  SectionEyebrow,
} from "@/components/marketing";
import { Layers, Shield, Zap } from "@/components/marketing/icons";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Features",
  description: `Explore what ${siteConfig.name} can do.`,
};

// TODO: replace with your product's real features.
const FEATURES = [
  {
    icon: Zap,
    title: "Feature one",
    body: "TODO: describe this feature and the outcome it drives.",
  },
  {
    icon: Layers,
    title: "Feature two",
    body: "TODO: describe this feature and the outcome it drives.",
  },
  {
    icon: Shield,
    title: "Feature three",
    body: "TODO: describe this feature and the outcome it drives.",
  },
  {
    icon: Zap,
    title: "Feature four",
    body: "TODO: describe this feature and the outcome it drives.",
  },
  {
    icon: Layers,
    title: "Feature five",
    body: "TODO: describe this feature and the outcome it drives.",
  },
  {
    icon: Shield,
    title: "Feature six",
    body: "TODO: describe this feature and the outcome it drives.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        eyebrow="Features"
        title="Everything you need in one place"
        subtitle="TODO: one or two sentences framing your feature set around the customer's job to be done."
        primaryCta={{ href: "/signup", label: "Get started" }}
        secondaryCta={{ href: "/pricing", label: "View pricing" }}
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="6xl">
          <div className="mb-14 flex flex-col items-center text-center">
            <SectionEyebrow label="Capabilities" align="center" />
            <h2 className="max-w-2xl font-display text-3xl font-extrabold tracking-tight text-content-emphasis sm:text-4xl">
              Built around how you actually work
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
        </MarketingContainer>
      </MarketingSection>

      <MarketingSection bg="surface">
        <MarketingContainer width="6xl">
          <CtaBanner
            headline="See it in action"
            subheading="TODO: reinforce value and point to the next step."
            primaryCta={{ href: "/signup", label: "Get started" }}
            secondaryCta={{ href: "/contact", label: "Talk to us" }}
          />
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
