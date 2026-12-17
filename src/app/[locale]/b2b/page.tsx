import { setRequestLocale, getTranslations } from "next-intl/server";
import { SiteNav } from "@/components/SiteNav";
import { InquiryForm } from "@/components/InquiryForm";
import { Reveal } from "@/components/Reveal";
import {
  IconPlane, IconMapPin, IconShield, IconHeart,
  IconBadge, IconHeadphones, IconStar, IconCheck,
} from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { pageMetadata } = await import("@/lib/seo");
  return pageMetadata(locale, "/b2b", "b2bTitle", "b2bDescription");
}

const WHO = [
  { Icon: IconPlane, t: "who1t", d: "who1d" },
  { Icon: IconMapPin, t: "who2t", d: "who2d" },
  { Icon: IconHeart, t: "who3t", d: "who3d" },
  { Icon: IconBadge, t: "who4t", d: "who4d" },
];

const WHY = [
  { Icon: IconShield, t: "why1t", d: "why1d" },
  { Icon: IconBadge, t: "why2t", d: "why2d" },
  { Icon: IconHeadphones, t: "why3t", d: "why3d" },
  { Icon: IconStar, t: "why4t", d: "why4d" },
];

export default async function B2BPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  setRequestLocale(rawLocale);
  const t = await getTranslations("b2b");

  return (
    <main>
      <SiteNav />

      <section className="page-hero page-hero-nav">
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
          <h2 className="sectitle">{t("whoTitle")}</h2>
        </Reveal>
        <div className="b2b-grid">
          {WHO.map((w) => (
            <div key={w.t} className="reveal b2b-card">
              <span className="b2b-ic"><w.Icon width={26} height={26} /></span>
              <h3>{t(w.t)}</h3>
              <p>{t(w.d)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY COOPERATE */}
      <section className="sec-soft">
        <div className="container">
          <Reveal className="sechead sechead-center">
            <h2 className="sectitle">{t("whyTitle")}</h2>
          </Reveal>
          <div className="b2b-grid">
            {WHY.map((w) => (
              <div key={w.t} className="reveal b2b-card b2b-card-why">
                <span className="b2b-ic b2b-ic-gold"><w.Icon width={24} height={24} /></span>
                <div>
                  <h3>{t(w.t)}</h3>
                  <p>{t(w.d)}</p>
                </div>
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
          <p className="b2b-checks">
            <span><IconCheck width={16} height={16} /> {t("why2t")}</span>
            <span><IconCheck width={16} height={16} /> {t("why3t")}</span>
            <span><IconCheck width={16} height={16} /> {t("why4t")}</span>
          </p>
        </div>
      </section>
    </main>
  );
}
