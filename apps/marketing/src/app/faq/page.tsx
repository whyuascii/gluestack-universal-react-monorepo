import type { Metadata } from "next";
import {
  CtaBanner,
  FaqAccordion,
  MarketingContainer,
  MarketingSection,
  PageHero,
} from "@/components/marketing";
import { getFaqCategories } from "@/components/marketing/pages/faq-data";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Frequently asked questions about ${siteConfig.name}.`,
};

export default function FaqPage() {
  const categories = getFaqCategories();
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        subtitle="TODO: reassure visitors that their common questions are answered below."
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="5xl">
          <FaqAccordion categories={categories} />
        </MarketingContainer>
      </MarketingSection>

      <MarketingSection bg="surface">
        <MarketingContainer width="6xl">
          <CtaBanner
            headline="Still have questions?"
            subheading="TODO: offer a direct line for anything not covered above."
            primaryCta={{ href: "/contact", label: "Contact us" }}
            secondaryCta={{ href: "/signup", label: "Get started" }}
          />
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
