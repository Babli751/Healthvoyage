import { SITE_URL } from "@/lib/site";

type FaqItem = { question: string; answer: string };

// Organization + WebSite + (optional) FAQPage JSON-LD for the home page.
// Helps Google show a richer result and understand the brand.
export function StructuredData({ faqs }: { faqs?: FaqItem[] }) {
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: "HealthVoyage",
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      description:
        "Medical-tourism platform connecting international patients with verified health resorts and sanatoriums abroad.",
      areaServed: ["Czech Republic", "Slovakia", "Slovenia", "Lithuania", "Hungary"],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        availableLanguage: ["English", "Russian", "Azerbaijani"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "HealthVoyage",
      publisher: { "@id": `${SITE_URL}/#org` },
      inLanguage: ["en", "ru", "az"],
    },
  ];

  if (faqs && faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  const json = { "@context": "https://schema.org", "@graph": graph };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }}
    />
  );
}
