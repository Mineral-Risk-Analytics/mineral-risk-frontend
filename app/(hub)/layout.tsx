import type { Metadata } from "next";
import { Source_Serif_4 } from "next/font/google";
import {
  organizationJsonLd,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  websiteJsonLd,
} from "@/lib/seo";
import "./hub.css";

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SITE_NAME} — Supply Chain Intelligence`,
  description: SITE_DESCRIPTION,
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    url: SITE_URL,
    title: `${SITE_NAME} — Supply Chain Intelligence`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — Supply Chain Intelligence`,
    description: SITE_DESCRIPTION,
  },
};

export default function HubLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`ih-root ${sourceSerif.variable}`}>
      {/* Site-level structured data (SEO pass 2026-11-30). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([organizationJsonLd(), websiteJsonLd()]),
        }}
      />
      {children}
    </div>
  );
}
