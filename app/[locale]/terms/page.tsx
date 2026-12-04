import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import ExternalLink from "@/components/ExternalLink";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";

const richText = {
  cdl: (chunks: React.ReactNode) => <ExternalLink href="http://www.cdlib.org/">{chunks}</ExternalLink>,
  dcc: (chunks: React.ReactNode) => <ExternalLink href="http://www.dcc.ac.uk/">{chunks}</ExternalLink>,
  cdlPrivacy: (chunks: React.ReactNode) => (
    <ExternalLink href="https://cdlib.org/about/policies-and-guidelines/privacy-statement/">{chunks}</ExternalLink>
  ),
  matomo: (chunks: React.ReactNode) => (
    <ExternalLink href="https://matomo.org/faq/new-to-piwik/personal-data-matomo-analytics-collects-and-why/">
      {chunks}
    </ExternalLink>
  ),
  privacy: (chunks: React.ReactNode) => <Link href={routePath("app.privacy")}>{chunks}</Link>,
  strong: (chunks: React.ReactNode) => <strong>{chunks}</strong>,
};

// Sections that are a heading and a single paragraph, in page order
const earlySections = ["dmpTool", "personalDetails", "privacyStatement"];
const laterSections = ["passwords", "analytics", "thirdParty", "revisions"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TermsPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const TermsPage = async () => {
  const t = await getTranslations("TermsPage");

  const renderSimpleSection = (key: string) => (
    <React.Fragment key={key}>
      <h2>{t(`sections.${key}.heading`)}</h2>
      <p>{t.rich(`sections.${key}.p1`, richText)}</p>
    </React.Fragment>
  );

  return (
    <StaticPage title={t("title")}>
      <p>{t.rich("intro", richText)}</p>

      {earlySections.map(renderSimpleSection)}
      <p>{t.rich("sections.privacyStatement.p2", richText)}</p>
      {renderSimpleSection("foi")}

      <h2>{t("sections.sharing.heading")}</h2>
      <p>{t.rich("sections.sharing.p1", richText)}</p>
      <p>{t.rich("sections.sharing.p2", richText)}</p>
      <p>{t.rich("sections.sharing.p3", richText)}</p>

      {laterSections.map(renderSimpleSection)}
    </StaticPage>
  );
};

export default TermsPage;
