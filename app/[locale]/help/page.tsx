import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import PageLinkCard, { PageLinkSection } from "@/components/PageLinkCard";

// Utils and other
import { routePath } from "@/utils/routes";

const ADMIN_HELP_URL = "https://github.com/CDLUC3/dmptool/wiki/Help-for-Administrators";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HelpPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const HelpPage = async () => {
  const t = await getTranslations("HelpPage");

  const helpSections: PageLinkSection[] = [
    {
      title: t("sectionHeading"),
      items: [
        {
          title: t("links.helpForResearchers"),
          description: t("linkDescriptions.helpForResearchers"),
          href: routePath("app.quickStartGuide"),
        },
        {
          title: t("links.helpForAdmins"),
          description: t("linkDescriptions.helpForAdmins"),
          href: ADMIN_HELP_URL,
          isExternal: true,
        },
        {
          title: t("links.dataManagementGuidance"),
          description: t("linkDescriptions.dataManagementGuidance"),
          href: routePath("app.generalGuidance"),
        },
      ],
    },
  ];

  return (
    <StaticPage title={t("title")}>
      <p>{t("p1")}</p>
      <PageLinkCard sections={helpSections} />
    </StaticPage>
  );
};

export default HelpPage;
