'use client'

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "react-aria-components";

// GraphQL
import { PublicPlansSearchQuery } from "@/generated/graphql";

// Utils and other
import { useToast } from "@/context/ToastContext";
import { Link } from "@/i18n/routing";
import { useFormatDateWithMonth } from "@/hooks/useFormatDate";
import { logECS, routePath } from "@/utils/index";
import { downloadPlanPdf } from "./downloadPlanPdf";
import styles from "./publicPlans.module.scss";

export type PublicPlan = PublicPlansSearchQuery["publicPlansSearch"]["items"][number];

// The landing page route takes the DOI without the resolver prefix, e.g. 10.48321/D1ABC123
export const toLandingSlug = (dmpId: string) => dmpId.replace(/^https?:\/\/(dx\.)?doi\.org\//, "");

// The path to the plan's public landing page (app/(embed)/[locale]/dmps/[...slug]). That route is a
// catch-all over the DOI's path segments, so keep the DOI's slash as a slash. routePath encodes it as %2F.
export const toLandingPath = (dmpId: string) =>
  routePath("dmp.landing", { slug: toLandingSlug(dmpId) }).replace(/%2F/gi, "/");

interface PublicPlanCardProps {
  plan: PublicPlan;
}

const PublicPlanCard: React.FC<PublicPlanCardProps> = ({ plan }) => {
  const t = useTranslations("PublicPlans.card");
  const Messages = useTranslations("PublicPlans.messages");
  const toastState = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const formatDate = useFormatDateWithMonth();
  const titleId = `public-plan-${plan.planId ?? plan.dmpId}`;
  const created = formatDate(plan.created);
  const language = plan.language || plan.languageCode;
  // The author (the user who created the plan) followed by the plan's affiliation
  const byline = [plan.ownerName, plan.ownerAffiliationName]
    .filter(Boolean)
    .join(", ");
  const landingHref = plan.dmpId ? toLandingPath(plan.dmpId) : null;
  const downloadHelpId = `${titleId}-download`;

  // Download the plan as a PDF, like the Download button on the plan's landing page
  const handleDownload = async () => {
    if (!plan.dmpId || isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadPlanPdf(toLandingSlug(plan.dmpId), plan.title || plan.dmpId);
    } catch (err) {
      logECS("error", "PublicPlanCard.handleDownload", {
        error: err,
        url: { path: routePath("app.publicPlans") },
      });
      toastState.add(Messages("errors.downloadFailed"), { type: "error" });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    // ARIA doesn't allow role="listitem" on an <article>, so a wrapper is the list item
    <div role="listitem">
      <article
        className={styles.planCard}
        data-featured={String(!!plan.featured)}
        aria-labelledby={titleId}
      >
        <div className={styles.planCardMain}>
          {/* {plan.featured && ( */}
          <span className={styles.featuredBadge}>{t("featured")}</span>
          {/* )} */}

          {plan.templateTitle && (
            <p className={styles.planTemplate}>{plan.templateTitle}</p>
          )}

          <h3 id={titleId} className={styles.planTitle}>
            {plan.dmpId ? (
              <Button
                className={`link ${styles.planTitleLink}`}
                onPress={handleDownload}
                isDisabled={isDownloading}
                aria-describedby={downloadHelpId}
              >
                {plan.title}
              </Button>
            ) : (
              plan.title
            )}
          </h3>
          {plan.dmpId && (
            <span id={downloadHelpId} className="hidden-accessibly">
              {isDownloading ? t("downloading") : t("downloadPdf")}
            </span>
          )}

          {byline && <p className={styles.planByline}>{byline}</p>}

          {(created || language) && (
            <div className={styles.planFacts}>
              {created && (
                <span>
                  <strong>{t("created")}:</strong> {created}
                </span>
              )}
              {language && (
                <span>
                  <strong>{t("language")}:</strong> {language}
                </span>
              )}
            </div>
          )}
        </div>

        {landingHref && plan.dmpId && (
          <p className={styles.planDmpId}>
            <span>{t("dmpId")}</span>{" "}
            <Link href={landingHref} className={styles.planDmpIdLink}>
              {plan.dmpId}
            </Link>
          </p>
        )}
      </article>
    </div>
  );
};

export default PublicPlanCard;
