import type { Metadata } from "next";
import { LegalDoc } from "@/components/marketing";
import { termsSections } from "@/components/marketing/pages/legal-sections";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern use of the service.",
};

export default function TermsPage() {
  return (
    <LegalDoc
      title="Terms of Service"
      // TODO: update the effective date when you publish real copy.
      lastUpdated="Last updated: TODO"
      sections={termsSections}
    />
  );
}
