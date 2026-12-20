import { setRequestLocale, getTranslations } from "next-intl/server";
import { SiteNav } from "@/components/SiteNav";
import { InquiryForm } from "@/components/InquiryForm";
import { Reveal } from "@/components/Reveal";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { pageMetadata } = await import("@/lib/seo");
  return pageMetadata(locale, "/b2b", "b2bTitle", "b2bDescription");
}

const WHO = ["who1", "who2", "who3", "who4"];
const WHY = ["why1", "why2", "why3", "why4"];

export default async function B2BPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  setRequestLocale(rawLocale);
  const t = await getTranslations("b2b");

  return (
    <main>
      <SiteNav />

      <section className="page-hero page-hero-nav b2b-hero">
        <div className="b2b-hero-bg" aria-hidden="true" />
        <div className="b2b-hero-scrim" aria-hidden="true" />
        <div className="container">
          <span className="eyebrow eyebrow-light">{t("kicker")}</span>
          <h1>{t("title")}</h1>
          <p>{t("heroSub")}</p>
          <p className="b2b-reasons">{t("ctaReasons")}</p>
        </div>
      </section>

      {/* WHO WE PARTNER WITH */}
      <section className="container sec">
        <Reveal className="sechead sechead-center">
          <span className="eyebrow">{t("kicker")}</span>
          <h2 className="sectitle">{t("whoTitle")}</h2>
        </Reveal>
        <div className="b2b-grid">
          {WHO.map((k) => (
            <div key={k} className="reveal b2b-card">
              <h3>{t(`${k}t`)}</h3>
              <p>{t(`${k}d`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY COOPERATE */}
      <section className="b2b-why-section">
        <div className="b2b-why-bg" aria-hidden="true" />
        <div className="b2b-why-scrim" aria-hidden="true" />
        <div className="container">
          <Reveal className="sechead sechead-center">
            <h2 className="sectitle" style={{ color: "#fff" }}>{t("whyTitle")}</h2>
          </Reveal>
          <div className="b2b-why-list b2b-why-list-dark">
            {WHY.map((k) => (
              <div key={k} className="reveal b2b-why-row">
                <h3>{t(`${k}t`)}</h3>
                <p>{t(`${k}d`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARTNER FORM */}
      <section className="container sec">
        <div className="b2b-form-wrap">
          <Reveal className="sechead sechead-center">
            <span className="eyebrow">{t("kicker")}</span>
            <h2 className="sectitle">{t("formTitle")}</h2>
            <p className="secsub">{t("formSub")}</p>
          </Reveal>
          <div className="b2b-form-card">
            <InquiryForm b2b />
          </div>
        </div>
      </section>
    </main>
  );
}
