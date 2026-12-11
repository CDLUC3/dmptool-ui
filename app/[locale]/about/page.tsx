import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import ExternalLink from "@/components/ExternalLink";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";

const externalLinks = {
  uc3: "https://www.cdlib.org/services/uc3/",
  cdl: "https://www.cdlib.org/",
  dataone: "https://www.dataone.org/",
  dcc: "http://www.dcc.ac.uk/",
  smithsonian: "https://www.si.edu/",
  ucla: "https://www.library.ucla.edu/",
  ucsd: "https://libraries.ucsd.edu/",
  illinois: "https://www.library.illinois.edu/",
  uva: "https://www.library.virginia.edu/",
  sloan: "https://sloan.org/",
  dmpId: "https://blog.datacite.org/announcing-dmp-ids/",
  version1: "https://blog.dmptool.org/2021/04/20/dmp-ids-and-the-dmptool-announcing-dmptool-v-3-1/",
  imlsGrant: "https://imls.gov/grants/awarded/lg-254861-ols-23",
  arlProject: "https://www.arl.org/building-a-scalable-data-management-infrastructure-for-strategic-institutional-coordination/",
  nsfGrant: "https://www.nsf.gov/awardsearch/showAward?AWD_ID=2332353&HistoricalAwards=false",
  api: "https://github.com/CDLUC3/dmsp_aws_prototype/wiki/api-overview",
  rdaSchema: "https://github.com/RDA-DMP-Common/RDA-DMP-Common-Standard/blob/master/examples/JSON/JSON-schema/1.0/maDMP-schema-1.0.json",
};

const richLinks = {
  ...Object.fromEntries(
    Object.entries(externalLinks).map(([tag, href]) => [
      tag,
      (chunks: React.ReactNode) => <ExternalLink href={href}>{chunks}</ExternalLink>,
    ])
  ),
  editorialBoard: (chunks: React.ReactNode) => <Link href={routePath("app.editorialBoard")}>{chunks}</Link>,
  contact: (chunks: React.ReactNode) => <Link href={routePath("app.contact")}>{chunks}</Link>,
  publicOrgs: (chunks: React.ReactNode) => <Link href={routePath("app.publicOrgs")}>{chunks}</Link>,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "AboutPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const AboutPage = async () => {
  const t = await getTranslations("AboutPage");

  return (
    <StaticPage title={t("title")}>
      <h2>{t("sections.whatIs.heading")}</h2>
      <p>{t("sections.whatIs.p1")}</p>

      <h2>{t("sections.background.heading")}</h2>
      <p>{t("sections.background.p1")}</p>
      <p>{t.rich("sections.background.p2", richLinks)}</p>
      <p>{t("sections.background.p3")}</p>
      <p>{t.rich("sections.background.p4", richLinks)}</p>

      <h2>{t("sections.machineActionable.heading")}</h2>
      <p>{t("sections.machineActionable.p1")}</p>
      <p>{t("sections.machineActionable.p2")}</p>
      <p>{t.rich("sections.machineActionable.p3", richLinks)}</p>
      <p>{t.rich("sections.machineActionable.p4", richLinks)}</p>
      <p>{t.rich("sections.machineActionable.p5", richLinks)}</p>

      <h2>{t("sections.participate.heading")}</h2>
      <p>{t.rich("sections.participate.p1", richLinks)}</p>
      <ul>
        <li>{t("sections.participate.list.customize")}</li>
        <li>
          {t("sections.participate.list.notify")}
          <ul>
            <li>{t("sections.participate.list.notifyItems.requirements")}</li>
            <li>{t("sections.participate.list.notifyItems.errors")}</li>
            <li>{t("sections.participate.list.notifyItems.performance")}</li>
          </ul>
        </li>
      </ul>
      <p>
        <Link href={routePath("app.signup")} className="button-link button--primary">
          {t("sections.participate.signUp")}
        </Link>
      </p>
    </StaticPage>
  );
};

export default AboutPage;
