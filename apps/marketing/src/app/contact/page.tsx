import type { Metadata } from "next";
import { MarketingContainer, MarketingSection, PageHero } from "@/components/marketing";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with the ${siteConfig.name} team.`,
};

/**
 * Contact page — mailto placeholder form (NO captcha, NO API wiring).
 *
 * TODO: wire this to your real contact endpoint. This static template submits via
 * the browser's `mailto:` handler so it needs no server. Before going live with a
 * real POST endpoint, add spam protection (e.g. a captcha) and server validation.
 */
const inputClass =
  "w-full rounded-lg border border-outline-200 bg-surface px-4 py-3 text-sm text-content placeholder:text-content-muted focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30";

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="We'd love to hear from you"
        subtitle="TODO: set expectations — response time, what to include, or a link to support docs."
      />

      <MarketingSection bg="canvas">
        <MarketingContainer width="xl">
          <form
            action={`mailto:${siteConfig.supportEmail}`}
            method="post"
            encType="text/plain"
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2">
              <label htmlFor="name" className="text-sm font-semibold text-content-emphasis">
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className={inputClass}
                placeholder="Your name"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-semibold text-content-emphasis">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="message" className="text-sm font-semibold text-content-emphasis">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                className={inputClass}
                placeholder="How can we help?"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-accent-600 px-8 text-base font-semibold text-content-inverse shadow-md transition-colors duration-fast hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40"
            >
              Send message
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-content-muted">
            Prefer email? Reach us at{" "}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="font-medium text-content-link hover:text-primary-600"
            >
              {siteConfig.supportEmail}
            </a>
            .
          </p>
        </MarketingContainer>
      </MarketingSection>
    </>
  );
}
