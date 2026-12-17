import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale, getMessages, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Footer } from "@/components/Footer";
import { RevealManager } from "@/components/Reveal";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Per-locale metadata + hreflang alternates so Google indexes EN/RU/AZ separately
// and shows the right language per country.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  const ogLocale = locale === "ru" ? "ru_RU" : locale === "az" ? "az_AZ" : "en_US";
  return {
    title: { default: t("homeTitle"), template: "%s · HealthVoyage" },
    description: t("homeDescription"),
    alternates: {
      canonical: locale === "en" ? "/" : `/${locale}`,
      languages: {
        en: "/",
        ru: "/ru",
        az: "/az",
        "x-default": "/",
      },
    },
    openGraph: {
      locale: ogLocale,
      alternateLocale: ["en_US", "ru_RU", "az_AZ"].filter((l) => l !== ogLocale),
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as never)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
      <Footer />
      <Suspense fallback={null}>
        <RevealManager />
      </Suspense>
    </NextIntlClientProvider>
  );
}
