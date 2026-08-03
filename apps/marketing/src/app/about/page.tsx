import type { Metadata } from "next";
import {
  CtaBanner,
  MarketingContainer,
  MarketingSection,
  PageHero,
  SectionEyebrow,
} from "@/components/marketing";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "About",
  description: `Learn about ${siteConfig.name} and the team behind it.`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title={`The story behind ${siteConfig.name}`}
        subtitle="TODO: one or two sentences on why you exist and who you serve."
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="2xl">
          <SectionEyebrow label="Our mission" />
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-content">
            {/* TODO: replace with your real story and mission. */}
            <p>
              TODO: Explain the problem you set out to solve and why it matters to your customers.
            </p>
            <p>
              TODO: Share what makes your approach different, and the principles that guide how you
              build.
            </p>
            <p>TODO: Close with where you&apos;re headed and an invitation to come along.</p>
          </div>
        </MarketingContainer>
      </MarketingSection>

      <MarketingSection bg="surface">
        <MarketingContainer width="6xl">
          <CtaBanner
            headline="Come build with us"
            subheading="TODO: point to a next step — careers, contact, or getting started."
            primaryCta={{ href: "/signup", label: "Get started" }}
            secondaryCta={{ href: "/contact", label: "Contact us" }}
          />
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
