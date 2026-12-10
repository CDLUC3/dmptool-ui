import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import CallToAction from "@/components/CallToAction";
import HomeNews from "@/components/HomeNews";
import HomeStats from "@/components/HomeStats";
import TransitionLink from "@/components/TransitionLink";

// Utils and other
import { cdnAssetUrl } from "@/utils/cdn";
import { routePath } from "@/utils/routes";
import { serverFetchAccessToken } from "@/utils/server/serverAuthHelper";
import { mockBlogPosts, mockSiteStats } from "./homeMockData";
import styles from "./home.module.scss";

const HERO_IMAGE = { file: "default2.webp", width: 3200, height: 1184 };
const NEWS_IMAGE = "news-img.webp";

const howItWorksItems = [
  { id: "customization", icon: "icon-1.svg", width: 80, height: 79 },
  { id: "dmpId", icon: "icon-2.svg", width: 84, height: 91 },
  { id: "guidance", icon: "icon-3.svg", width: 91, height: 91 },
  { id: "feedback", icon: "icon-4.svg", width: 111, height: 91 },
  { id: "wizard", icon: "icon-5.svg", width: 86, height: 91 },
  { id: "resources", icon: "icon-6.svg", width: 91, height: 91 },
];

const benefitGroups = ["funders", "researchers", "institutions"];
const benefitParagraphs = ["p1", "p2", "p3"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HomePage" });
  return { title: `${t("hero.heading")} | DMP Tool` };
}

const Home = async () => {
  const t = await getTranslations("HomePage");
  const isAuthenticated = !!(await serverFetchAccessToken());
  const getStartedHref = isAuthenticated ? routePath("projects.index") : routePath("app.login");
  const heroClasses = isAuthenticated ? `${styles.hero} ${styles.underSubheader}` : styles.hero;

  return (
    <main id="mainContent" className={styles.home}>
      <section className={heroClasses}>
        <img
          src={cdnAssetUrl(HERO_IMAGE.file)}
          alt=""
          width={HERO_IMAGE.width}
          height={HERO_IMAGE.height}
          className={styles.heroImage}
          fetchPriority="high"
        />
        <div className={styles.container}>
          <div className={styles.heroText}>
            <h1 className={styles.heroHeading}>{t("hero.heading")}</h1>
            <p>{t("hero.description")}</p>
            <TransitionLink href={getStartedHref} className={styles.getStarted}>
              {t("getStarted")}
            </TransitionLink>
          </div>
        </div>
      </section>

      <div className={styles.container}>
        <section className={styles.howItWorks}>
          <h2 className={styles.sectionHeading}>{t("howItWorks.heading")}</h2>
          <p className={styles.sectionDescription}>{t("howItWorks.description")}</p>
          <ul className={styles.iconGrid}>
            {howItWorksItems.map((item) => (
              <li key={item.id} className={styles.iconGridItem}>
                <img
                  src={cdnAssetUrl(item.icon)}
                  alt=""
                  width={item.width}
                  height={item.height}
                  className={styles.icon}
                  loading="lazy"
                />
                <p>{t(`howItWorks.items.${item.id}`)}</p>
              </li>
            ))}
          </ul>
        </section>

        <CallToAction
          heading={t("gettingStarted.heading")}
          description={t("gettingStarted.description")}
          linkText={t("getStarted")}
          href={getStartedHref}
          showArrow
          className={styles.gettingStarted}
        />
      </div>

      <div className={styles.benefits}>
        <div className={`${styles.container} ${styles.benefitsInner}`}>
          <section>
            <div className={styles.benefitsIntro}>
              <h2 className={styles.sectionHeading}>{t("benefits.heading")}</h2>
              <p className={styles.sectionDescription}>{t("benefits.description")}</p>
            </div>
            <ul className={styles.benefitCards}>
              {benefitGroups.map((group) => (
                <li key={group} className={styles.benefitCard}>
                  <h3>{t(`benefits.${group}.heading`)}</h3>
                  {benefitParagraphs.map((paragraph) => (
                    <p key={paragraph}>{t(`benefits.${group}.${paragraph}`)}</p>
                  ))}
                </li>
              ))}
            </ul>
          </section>

          <CallToAction
            heading={t("join.heading")}
            description={t("join.description")}
            linkText={t("join.button")}
            href={routePath("app.membership")}
            variant="blue"
          />
        </div>
      </div>

      <div className={styles.container}>
        <HomeStats stats={mockSiteStats} />
      </div>

      <div className={styles.newsBand}>
        <div className={styles.container}>
          <HomeNews posts={mockBlogPosts} imageUrl={cdnAssetUrl(NEWS_IMAGE)} />
        </div>
      </div>
    </main>
  );
};

export default Home;
