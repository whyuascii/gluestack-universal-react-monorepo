import type { Metadata } from "next";
import {
  MarketingButton,
  MarketingCard,
  MarketingContainer,
  MarketingSection,
  PageHero,
  SectionEyebrow,
} from "@/components/marketing";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Download",
  description: `Get the ${siteConfig.name} app on every device.`,
};

// TODO: replace hrefs with your real App Store / Google Play / web-app URLs.
const PLATFORMS = [
  { name: "iOS", blurb: "Download from the App Store.", href: "/signup", cta: "Get for iOS" },
  { name: "Android", blurb: "Download from Google Play.", href: "/signup", cta: "Get for Android" },
  { name: "Web", blurb: "Use it right in your browser.", href: "/signup", cta: "Open web app" },
];

export default function DownloadPage() {
  return (
    <>
      <PageHero
        eyebrow="Download"
        title={`Take ${siteConfig.name} anywhere`}
        subtitle="TODO: describe the cross-platform experience and why it's worth installing."
        primaryCta={{ href: "/signup", label: "Get started" }}
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="6xl">
          <div className="mb-12 flex flex-col items-center text-center">
            <SectionEyebrow label="Available on" align="center" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-content-emphasis sm:text-4xl">
              One account, every device
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLATFORMS.map((p) => (
              <MarketingCard key={p.name}>
                <h3 className="mb-2 font-display text-lg font-bold text-content-emphasis">
                  {p.name}
                </h3>
                <p className="mb-6 flex-1 leading-relaxed text-content-muted">{p.blurb}</p>
                <MarketingButton href={p.href} variant="outlineNeutral" fullWidth>
                  {p.cta}
                </MarketingButton>
              </MarketingCard>
            ))}
          </div>
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
