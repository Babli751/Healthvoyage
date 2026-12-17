import type { Metadata } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HealthVoyage — Health Resorts & Sanatoriums Abroad",
    template: "%s · HealthVoyage",
  },
  description:
    "Compare trusted health resorts and sanatoriums abroad — Czech Republic, Slovakia, Slovenia, Lithuania and Hungary. Mineral springs, thermal baths, Naftalan oil, mud therapy and rehabilitation, with free coordinator support.",
  keywords: [
    "medical tourism", "health resorts abroad", "sanatoriums", "balneology",
    "spa treatment Czech Republic", "Karlovy Vary spa", "Slovakia spa resorts",
    "Slovenia thermal spa", "Lithuania sanatorium", "Hungary thermal baths",
    "mineral springs", "mud therapy", "rehabilitation abroad", "Naftalan therapy",
  ],
  applicationName: "HealthVoyage",
  authors: [{ name: "HealthVoyage" }],
  openGraph: {
    type: "website",
    siteName: "HealthVoyage",
    title: "HealthVoyage — Health Resorts & Sanatoriums Abroad",
    description:
      "Trusted health resorts and sanatoriums abroad with free coordinator support — Czech Republic, Slovakia, Slovenia, Lithuania, Hungary and more.",
    images: ["/logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "HealthVoyage — Health Resorts & Sanatoriums Abroad",
    description:
      "Trusted health resorts and sanatoriums abroad with free coordinator support.",
    images: ["/logo.png"],
  },
  robots: { index: true, follow: true },
};

// Root layout: provides <html>/<body> for every branch (admin, api, and the
// localized public site). The locale-specific chrome (i18n provider, Footer)
// lives in src/app/[locale]/layout.tsx.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
