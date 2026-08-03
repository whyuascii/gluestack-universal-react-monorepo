import type { Metadata } from "next";
import { LegalDoc } from "@/components/marketing";
import { privacySections } from "@/components/marketing/pages/legal-sections";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How we collect, use, and protect your information.",
};

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy Policy"
      // TODO: update the effective date when you publish real copy.
      lastUpdated="Last updated: TODO"
      sections={privacySections}
    />
  );
}
