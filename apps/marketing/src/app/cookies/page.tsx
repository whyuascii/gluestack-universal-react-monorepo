import type { Metadata } from "next";
import { LegalDoc } from "@/components/marketing";
import { cookieSections } from "@/components/marketing/pages/legal-sections";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How we use cookies and similar technologies.",
};

export default function CookiesPage() {
  return (
    <LegalDoc
      title="Cookie Policy"
      // TODO: update the effective date when you publish real copy.
      lastUpdated="Last updated: TODO"
      sections={cookieSections}
    />
  );
}
