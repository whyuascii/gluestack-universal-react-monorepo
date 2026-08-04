/**
 * Legal document content — GENERIC PLACEHOLDER TEMPLATES.
 *
 * ⚠️  TODO: This is NOT legal advice and NOT a real policy. Every section below
 * is boilerplate scaffolding. Replace all copy with your own lawyer-reviewed
 * Privacy Policy, Terms of Service, and Cookie Policy before you launch. Do not
 * ship these placeholders to production.
 *
 * Multi-paragraph bodies use "\n\n" to separate paragraphs (LegalDoc splits them
 * into real <p> elements).
 */

export interface LegalSection {
  id: string;
  title: string;
  content: string;
}

export const privacySections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content:
      "TODO: Replace with your real Privacy Policy. This placeholder explains, in plain language, what personal information you collect, why you collect it, and how you use it.\n\nThis template is provided for scaffolding only and is not legal advice.",
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    content:
      "TODO: Describe the categories of data you collect (account details, usage data, device information, etc.) and how each is gathered — directly from the user, automatically, or from third parties.",
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    content:
      "TODO: List the purposes for which you process personal data, such as providing the service, communicating with users, improving the product, and meeting legal obligations.",
  },
  {
    id: "sharing",
    title: "Sharing and disclosure",
    content:
      "TODO: Explain when and with whom you share data (service providers, legal requirements, business transfers) and the safeguards you apply.",
  },
  {
    id: "your-rights",
    title: "Your rights and choices",
    content:
      "TODO: Summarize the rights available to your users (access, correction, deletion, portability, opt-out) and how they can exercise them.",
  },
  {
    id: "contact",
    title: "Contact us",
    content:
      "TODO: Provide a contact method for privacy questions and, where required, the identity of your data controller / representative.",
  },
];

export const termsSections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    content:
      "TODO: Replace with your real Terms of Service. This placeholder states that by using the service the user agrees to these terms.\n\nThis template is provided for scaffolding only and is not legal advice.",
  },
  {
    id: "use-of-service",
    title: "Use of the service",
    content:
      "TODO: Describe permitted and prohibited uses, account responsibilities, and any eligibility requirements.",
  },
  {
    id: "accounts",
    title: "Accounts",
    content:
      "TODO: Explain account creation, security responsibilities, and the conditions under which accounts may be suspended or terminated.",
  },
  {
    id: "payment",
    title: "Fees and payment",
    content:
      "TODO: Cover pricing, billing, renewals, and refunds for any paid plans. Keep this consistent with your Pricing page.",
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    content:
      "TODO: Include your warranty disclaimers and limitation-of-liability language, as reviewed by counsel.",
  },
  {
    id: "changes",
    title: "Changes to these terms",
    content:
      "TODO: Explain how you will notify users of changes and when updated terms take effect.",
  },
];

export const cookieSections: LegalSection[] = [
  {
    id: "what-are-cookies",
    title: "What are cookies?",
    content:
      "TODO: Replace with your real Cookie Policy. This placeholder explains what cookies and similar technologies are and why websites use them.\n\nThis template is provided for scaffolding only and is not legal advice.",
  },
  {
    id: "how-we-use-cookies",
    title: "How we use cookies",
    content:
      "TODO: Describe the categories of cookies you use — essential, analytics, advertising — and what each does. Keep this aligned with the categories in your cookie consent banner.",
  },
  {
    id: "managing-cookies",
    title: "Managing your preferences",
    content:
      'TODO: Explain how users control cookies, including via the "Cookie Settings" link in the footer and their browser settings.',
  },
];
