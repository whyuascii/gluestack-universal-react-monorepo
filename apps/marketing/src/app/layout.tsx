import { Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { siteConfig } from "@/config/site";
import {
  StructuredData,
  defaultMetadata,
  generateOrganizationSchema,
  generateWebSiteSchema,
} from "@/lib/seo";

/**
 * Root layout for the public marketing site (static export).
 *
 * Fonts, head resource hints, sitewide JSON-LD, the LIGHT providers, and the
 * marketing nav/footer shell. No react-native-web registry — every page here is
 * plain HTML.
 *
 * TODO: swap the font, theme color, and JSON-LD for your brand.
 */

// TODO: replace with your brand typeface(s). Inter is a neutral default; it maps
// to --font-sans / --font-display so the design tokens resolve.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Backend origin for a <link rel="preconnect"> hint. Parsed defensively so a
// missing/invalid env var can never break the render.
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "https://api.example.com").origin;
  } catch {
    return "https://api.example.com";
  }
})();

export const metadata = defaultMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        {/* Resource hints — warm up handshakes to third-party origins. */}
        <link rel="preconnect" href={apiOrigin} crossOrigin="anonymous" />
        {/* Structured Data (JSON-LD) for rich search results */}
        <StructuredData data={[generateOrganizationSchema(), generateWebSiteSchema()]} />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased flex flex-col min-h-dvh bg-surface-canvas text-content`}
      >
        <Providers>
          <MarketingNavbar />
          <main id="main-content" className="flex flex-1 flex-col">
            {children}
          </main>
          <MarketingFooter />
        </Providers>
      </body>
    </html>
  );
}
