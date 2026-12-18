import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import ParticipatingInstitutionsTable from "./ParticipatingInstitutionsTable";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "PublicOrgsPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const PublicOrgsPage = async () => {
  const t = await getTranslations("PublicOrgsPage");

  return (
    <StaticPage title={t("title")}>
      <p>
        {t.rich("p1", {
          about: (chunks) => <Link href={routePath("app.about")}>{chunks}</Link>,
        })}
      </p>
      <ParticipatingInstitutionsTable />
    </StaticPage>
  );
};

export default PublicOrgsPage;
