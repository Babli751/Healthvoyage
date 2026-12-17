import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Build per-locale metadata for a static public page, with hreflang alternates
// (en/ru/az + x-default) so Google indexes each language and shows the right one
// per country. `path` is the EN path without locale prefix, e.g. "/sanatoriums"
// (use "" for the home page). `titleKey`/`descKey` live in the `seo` namespace.
export async function pageMetadata(
  locale: string,
  path: string,
  titleKey: string,
  descKey: string
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "seo" });
  const en = path || "/";
  const ru = `/ru${path}`;
  const az = `/az${path}`;
  const canonical = locale === "en" ? en : locale === "ru" ? ru : az;
  const ogLocale = locale === "ru" ? "ru_RU" : locale === "az" ? "az_AZ" : "en_US";

  return {
    title: t(titleKey),
    description: t(descKey),
    alternates: {
      canonical,
      languages: { en, ru, az, "x-default": en },
    },
    openGraph: {
      title: t(titleKey),
      description: t(descKey),
      locale: ogLocale,
    },
  };
}
