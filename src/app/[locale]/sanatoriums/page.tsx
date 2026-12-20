import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { SiteNav } from "@/components/SiteNav";
import { SanatoriumCard } from "@/components/SanatoriumCard";
import type { Locale } from "@/lib/queries";
import {
  searchSanatoriums,
  getCountries,
  getTreatments,
  getCountryBySlug,
  getTreatmentBySlug,
} from "@/lib/queries";
import { paginate, pageNum } from "@/components/admin/Pagination";
import { CatalogPager } from "@/components/CatalogPager";

export const dynamic = "force-dynamic";

const PER_PAGE = 12;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { pageMetadata } = await import("@/lib/seo");
  return pageMetadata(locale, "/sanatoriums", "sanatoriumsTitle", "sanatoriumsDescription");
}

interface SearchParams {
  country?: string;
  treatment?: string;
  q?: string;
  page?: string;
}

export default async function SanatoriumsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(rawLocale);
  const tr = await getTranslations();
  const { country, treatment, q, page: pageRaw } = await searchParams;

  const [sanatoriums, countries, treatments, activeCountry, activeTreatment] =
    await Promise.all([
      searchSanatoriums({ country, treatment, q, locale }),
      getCountries(locale),
      getTreatments(locale),
      country ? getCountryBySlug(country, locale) : Promise.resolve(null),
      treatment ? getTreatmentBySlug(treatment, locale) : Promise.resolve(null),
    ]);

  const title = activeCountry
    ? `${activeCountry.flag} ${activeCountry.name}`
    : activeTreatment
      ? `${activeTreatment.name}`
      : q
        ? `“${q}”`
        : tr("sanatoriums.title");

  const total = sanatoriums.length;
  const page = pageNum(pageRaw, total, PER_PAGE);
  const pageItems = paginate(sanatoriums, page, PER_PAGE);

  const basePath = `${locale === "en" ? "" : "/" + locale}/sanatoriums`;

  return (
    <main>
      <SiteNav />
      <section className="catalog-hero catalog-hero-img">
        <div className="catalog-hero-bg" aria-hidden="true" />
        <div className="catalog-hero-scrim" aria-hidden="true" />
        <div className="container catalog-hero-inner">
          <span className="eyebrow eyebrow-light">{tr("nav.sanatoriums")}</span>
          <h1>{title}</h1>
          <p className="catalog-count">{total} {tr("common.resorts")}</p>

          {/* search + country + treatment, all in the header */}
          <form action={basePath} className="catalog-filterbar" method="get">
            <input
              className="catalog-fb-search"
              type="text"
              name="q"
              defaultValue={q ?? ""}
              placeholder={tr("sanatoriums.searchPlaceholder")}
            />
            <select className="catalog-fb-select" name="country" defaultValue={country ?? ""}>
              <option value="">{tr("sanatoriums.filterCountry")}: {tr("sanatoriums.filterAll")}</option>
              {countries.map((c) => (
                <option key={c.id} value={c.slug}>{c.flag} {c.name}</option>
              ))}
            </select>
            <select className="catalog-fb-select" name="treatment" defaultValue={treatment ?? ""}>
              <option value="">{tr("sanatoriums.filterTreatment")}: {tr("sanatoriums.filterAll")}</option>
              {treatments.map((t) => (
                <option key={t.id} value={t.slug}>{t.name}</option>
              ))}
            </select>
            <button type="submit" className="grad-primary">{tr("home.searchBtn")}</button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {(country || treatment || q) && (
            <div className="catalog-active">
              <Link href="/sanatoriums" className="catalog-clear">✕ {tr("sanatoriums.filterAll")}</Link>
            </div>
          )}

          {total === 0 ? (
            <div className="empty">{tr("sanatoriums.noResults")} <Link href="/sanatoriums" style={{ color: "var(--brand)" }}>{tr("sanatoriums.filterAll")}</Link></div>
          ) : (
            <>
              <div className="scard-grid">
                {pageItems.map((s) => (
                  <SanatoriumCard
                    key={s.id}
                    slug={s.slug}
                    name={s.name}
                    city={s.city}
                    country={s.country_name}
                    flag={s.country_flag}
                    stars={s.stars}
                    summary={s.summary}
                    image={s.image}
                    treatments={s.treatments}
                  />
                ))}
              </div>
              <CatalogPager
                basePath={basePath}
                params={{ q, country, treatment }}
                page={page}
                total={total}
                perPage={PER_PAGE}
              />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
