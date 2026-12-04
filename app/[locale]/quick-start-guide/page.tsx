import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";
import styles from "./quickStartGuide.module.scss";

const SCREENSHOT_BASE_URL =
  "https://github.com/CDLUC3/dmptool/blob/f052f450e4f9e64af9a28c3a629c929d4476c7a3/docs/quickstartguide";

// Anchor ids match the old page so existing deep links keep working
const sectionIds = {
  whoCanUse: "who-can-use-the-tool",
  dashboard: "overview-of-my-dashboard",
  createPlan: "how-do-i-create-a-data-management-plan",
  getHelp: "how-do-i-get-help-from-someone-at-my-institution",
} as const;

// The old page lists the Finalize tab twice; the order is kept as published
const features = ["projectDetails", "collaborators", "writePlan", "researchOutputs", "finalize", "download", "finalize"];

const richText = {
  membership: (chunks: React.ReactNode) => <Link href={routePath("app.membership")}>{chunks}</Link>,
  publicPlans: (chunks: React.ReactNode) => <Link href={routePath("app.publicPlans")}>{chunks}</Link>,
  funderRequirements: (chunks: React.ReactNode) => <Link href={routePath("app.funderRequirements")}>{chunks}</Link>,
  strong: (chunks: React.ReactNode) => <strong>{chunks}</strong>,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "QuickStartGuidePage" });
  return { title: `${t("title")} | DMP Tool` };
}

const QuickStartGuidePage = async () => {
  const t = await getTranslations("QuickStartGuidePage");

  const renderFeature = (feature: string, index: number) => {
    const text = t.rich(`sections.createPlan.features.${feature}`, richText);

    if (feature !== "finalize") {
      return <li key={`${feature}-${index}`}>{text}</li>;
    }

    return (
      <li key={`${feature}-${index}`}>
        {text}
        <ol>
          <li>{t("sections.createPlan.features.finalizeItems.visibility")}</li>
          <li>
            {t("sections.createPlan.features.finalizeItems.register")}
            <ul>
              <li>{t("sections.createPlan.features.registerItems.answered")}</li>
              <li>{t("sections.createPlan.features.registerItems.funder")}</li>
              <li>{t("sections.createPlan.features.registerItems.orcid")}</li>
              <li>{t("sections.createPlan.features.registerItems.notMock")}</li>
            </ul>
          </li>
        </ol>
      </li>
    );
  };

  return (
    <StaticPage title={t("title")}>
      <nav aria-labelledby="quick-start-contents">
        <h2 id="quick-start-contents">{t("contentsHeading")}</h2>
        <ul>
          {(Object.keys(sectionIds) as (keyof typeof sectionIds)[]).map((key) => (
            <li key={key}>
              <a href={`#${sectionIds[key]}`}>{t(`contents.${key}`)}</a>
            </li>
          ))}
        </ul>
      </nav>

      <h2 id={sectionIds.whoCanUse} className={styles.section}>{t("sections.whoCanUse.heading")}</h2>
      <p>{t("sections.whoCanUse.p1")}</p>
      <ul>
        <li>{t("sections.whoCanUse.list.create")}</li>
        <li>{t("sections.whoCanUse.list.coAuthor")}</li>
        <li>{t.rich("sections.whoCanUse.list.institutional", richText)}</li>
      </ul>

      <h2 id={sectionIds.dashboard} className={styles.section}>{t("sections.dashboard.heading")}</h2>
      <p>{t("sections.dashboard.p1")}</p>
      <p>{t.rich("sections.dashboard.p2", richText)}</p>
      <img
        src={`${SCREENSHOT_BASE_URL}/dashboard.png?raw=true`}
        alt={t("sections.dashboard.screenshotAlt")}
        width={1432}
        height={1108}
        className={styles.screenshot}
        loading="lazy"
      />

      <h2 id={sectionIds.createPlan} className={styles.section}>{t("sections.createPlan.heading")}</h2>
      <h3>{t("sections.createPlan.startHeading")}</h3>
      <p>{t("sections.createPlan.p1")}</p>
      <img
        src={`${SCREENSHOT_BASE_URL}/create_plan.png?raw=true`}
        alt={t("sections.createPlan.screenshotAlt")}
        width={1426}
        height={938}
        className={styles.screenshot}
        loading="lazy"
      />
      <ol>
        <li>{t("sections.createPlan.steps.title")}</li>
        <li>{t("sections.createPlan.steps.organization")}</li>
        <li>{t.rich("sections.createPlan.steps.funder", richText)}</li>
      </ol>
      <p>{t("sections.createPlan.p2")}</p>
      <p>{t("sections.createPlan.p3")}</p>
      <p>{t("sections.createPlan.p4")}</p>

      <h3>{t("sections.createPlan.featuresHeading")}</h3>
      <p>{t("sections.createPlan.featuresIntro")}</p>
      <ul>{features.map(renderFeature)}</ul>

      <h3>{t("sections.createPlan.shareHeading")}</h3>
      <p>{t("sections.createPlan.shareP1")}</p>
      <p>{t("sections.createPlan.shareP2")}</p>
      <ul>
        <li>{t("sections.createPlan.visibility.private")}</li>
        <li>{t("sections.createPlan.visibility.organizational")}</li>
        <li>{t.rich("sections.createPlan.visibility.public", richText)}</li>
      </ul>
      <p>{t("sections.createPlan.shareP3")}</p>

      <h2 id={sectionIds.getHelp} className={styles.section}>{t("sections.getHelp.heading")}</h2>
      <p>{t("sections.getHelp.p1")}</p>
      <p>{t("sections.getHelp.p2")}</p>
    </StaticPage>
  );
};

export default QuickStartGuidePage;
