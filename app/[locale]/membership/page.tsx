import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "MembershipPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const MembershipPage = async () => {
  const t = await getTranslations("MembershipPage");

  return (
    <StaticPage title={t("title")}>
      <p>{t("p1")}</p>
      <p>{t("p2")}</p>
      <p>{t("p3")}</p>
      <ul>
        <li>{t("list.customize")}</li>
        <li>{t("list.contribute")}</li>
        <li>
          {t("list.notify")}
          <ul>
            <li>{t("list.notifyItems.requirements")}</li>
            <li>{t("list.notifyItems.errors")}</li>
            <li>{t("list.notifyItems.performance")}</li>
          </ul>
        </li>
      </ul>
      <p>
        <Link href={routePath("app.contact")} className="button-link button--primary">
          {t("signUp")}
        </Link>
      </p>
    </StaticPage>
  );
};

export default MembershipPage;
