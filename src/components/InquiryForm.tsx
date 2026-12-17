"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitInquiry, type InquiryState } from "@/app/[locale]/contact/actions";

interface Props {
  sanatoriumId?: number;
  sanatoriumName?: string;
  compact?: boolean;
  b2b?: boolean;
}

export function InquiryForm({ sanatoriumId, sanatoriumName, compact, b2b }: Props) {
  const t = useTranslations("form");
  const [state, action, pending] = useActionState<InquiryState | null, FormData>(submitInquiry, null);

  if (state?.ok) {
    return (
      <div className="inquiry-success">
        <div className="inquiry-success-icon">✓</div>
        <h3>{t("successTitle")}</h3>
        <p>{sanatoriumName ? t("successBodyResort", { name: sanatoriumName }) : t("successBody")}</p>
      </div>
    );
  }

  return (
    <form action={action} className={`inquiry-form ${compact ? "compact" : ""}`}>
      {sanatoriumId && <input type="hidden" name="sanatoriumId" value={sanatoriumId} />}
      {sanatoriumName && <input type="hidden" name="sanatoriumName" value={sanatoriumName} />}
      {b2b && <input type="hidden" name="inquiryType" value="b2b" />}

      {/* honeypot */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hp-field" aria-hidden="true" />

      {b2b && (
        <div className="inquiry-grid">
          <label className="field">
            <span>{t("orgName")}</span>
            <input name="orgName" required autoComplete="organization" />
          </label>
          <label className="field">
            <span>{t("orgType")}</span>
            <select name="orgType" defaultValue="">
              <option value="" disabled>{t("orgTypeSelect")}</option>
              <option value="travel-agency">{t("orgTravelAgency")}</option>
              <option value="tour-operator">{t("orgTourOperator")}</option>
              <option value="medical">{t("orgMedical")}</option>
              <option value="other">{t("orgOther")}</option>
            </select>
          </label>
        </div>
      )}

      <div className="inquiry-grid">
        <label className="field">
          <span>{b2b ? t("contactName") : t("fullName")}</span>
          <input name="name" required autoComplete="name" />
        </label>
        <label className="field">
          <span>{t("email")}</span>
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label className="field">
          <span>{t("phone")}</span>
          <input name="phone" autoComplete="tel" />
        </label>
        <label className="field">
          <span>{t("country")}</span>
          <input name="country" autoComplete="country-name" />
        </label>
      </div>

      {b2b && (
        <label className="field">
          <span>{t("interest")}</span>
          <input name="interest" placeholder={t("interestPlaceholder")} />
        </label>
      )}

      <label className="field">
        <span>{b2b ? t("b2bHelp") : t("help")}</span>
        <textarea
          name="message"
          required
          rows={compact ? 3 : 4}
          placeholder={b2b ? t("b2bPlaceholder") : sanatoriumName ? t("placeholderResort", { name: sanatoriumName }) : t("placeholderGeneric")}
        />
      </label>

      {state?.error && <p className="form-error">{state.error}</p>}

      <button className="btn" type="submit" disabled={pending}>
        {pending ? t("sending") : t("submit")}
      </button>
      <p className="inquiry-note">{t("note")}</p>
    </form>
  );
}
