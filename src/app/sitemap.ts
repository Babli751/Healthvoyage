import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import {
  getAllCountriesForStatic,
  getAllSanatoriumSlugs,
  getAllTreatmentSlugs,
  getAllBlogSlugs,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

// EN lives at the root; ru/az are prefixed. Build hreflang alternates for each URL.
function entry(path: string, priority = 0.7, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "weekly"): MetadataRoute.Sitemap[number] {
  const languages: Record<string, string> = {
    en: `${SITE_URL}${path || "/"}`,
    ru: `${SITE_URL}/ru${path}`,
    az: `${SITE_URL}/az${path}`,
    "x-default": `${SITE_URL}${path || "/"}`,
  };
  return {
    url: `${SITE_URL}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency,
    priority,
    alternates: { languages },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = ["", "/sanatoriums", "/destinations", "/treatments", "/b2b", "/about", "/contact", "/blog"];

  let countries: { slug: string }[] = [];
  let sanatoriums: { slug: string }[] = [];
  let treatments: { slug: string }[] = [];
  let blog: { slug: string }[] = [];
  try {
    [countries, sanatoriums, treatments, blog] = await Promise.all([
      getAllCountriesForStatic(),
      getAllSanatoriumSlugs(),
      getAllTreatmentSlugs(),
      getAllBlogSlugs(),
    ]);
  } catch {
    // DB unavailable at build/preview — still emit the static pages.
  }

  const urls: MetadataRoute.Sitemap = [];
  // Static pages (home gets top priority).
  for (const p of staticPaths) urls.push(entry(p, p === "" ? 1 : 0.8));
  // DB-driven pages.
  for (const c of countries) urls.push(entry(`/destinations/${c.slug}`, 0.7));
  for (const s of sanatoriums) urls.push(entry(`/sanatoriums/${s.slug}`, 0.6));
  for (const t of treatments) urls.push(entry(`/treatments/${t.slug}`, 0.6));
  for (const b of blog) urls.push(entry(`/blog/${b.slug}`, 0.5, "monthly"));

  return urls;
}
