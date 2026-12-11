import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";

const richText = {
  email: (chunks: React.ReactNode) => <a href="mailto:dmptool@ucop.edu">{chunks}</a>,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "PrivacyPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const PrivacyPage = async () => {
  const t = await getTranslations("PrivacyPage");

  return (
    <StaticPage title={t("title")}>
      <h2>{t("heading")}</h2>
      <p>{t("p1")}</p>
      <p>{t("p2")}</p>
      <p>{t("p3")}</p>
      <ul>
        <li>{t("list.access")}</li>
        <li>{t("list.news")}</li>
        <li>{t("list.security")}</li>
      </ul>
      <p>{t("p4")}</p>
      <p>{t.rich("p5", richText)}</p>
      <h2>{t("revisionsHeading")}</h2>
      <p>{t("p6")}</p>
    </StaticPage>
  );
};

export default PrivacyPage;
