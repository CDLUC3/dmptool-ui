"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useAuthContext } from "@/context/AuthContext";
import ExternalLink from "@/components/ExternalLink";
import { routePath } from "@/utils/routes";
import styles from "./footer.module.scss";

function Footer() {
  const t = useTranslations("Footer");
  const Global = useTranslations("Global");
  const { isAuthenticated } = useAuthContext();

  return (
    <>
      <footer className={styles.footerWrapper}>
        <div className={styles["footer-links"]}>
          <div className={`${styles["dmpui-frontend-container"]} ${styles["dmpui-frontend"]}`}>
            <div className={styles["footer-links-grid"]}>
              <div className={styles["footer-links-logo"]}>
                <Image
                  src="/images/DMP-White-Landscape.svg"
                  className={styles.icon}
                  width={230}
                  height={33}
                  alt={t("logoAlt")}
                />
                <p>
                  <Link
                    href={routePath(isAuthenticated ? "projects.index" : "app.login")}
                    className={`${styles["dmpui-frontend-btn"]} ${styles["dmpui-frontend-btn-secondary"]} ${styles["with-mark"]}`}
                  >
                    {t("getStarted")}
                  </Link>
                </p>
              </div>

              <div className={styles["footer-links-quicklinks"]}>
                <h4>{t("quickLinks")}</h4>
                <ul>
                  <li>
                    <Link href={routePath("app.funderRequirements")}>{t("funderRequirements")}</Link>
                  </li>
                  <li>
                    <Link href={routePath("app.publicPlans")}>{t("publicPlans")}</Link>
                  </li>
                  <li>
                    <Link href={routePath("app.help")}>{t("help")}</Link>
                  </li>
                  <li>
                    <Link href={routePath("app.terms")}>{t("termsAndPrivacy")}</Link>
                  </li>
                  <li>
                    <Link href={routePath("app.contact")}>{t("contact")}</Link>
                  </li>
                  <li>
                    <Link href={routePath("app.login")}>{t("login")}</Link>
                  </li>
                </ul>
              </div>

              <div className={styles["footer-links-external"]}>
                <h4>{t("externalLinks")}</h4>
                <ul>
                  <li>
                    <ExternalLink href="https://github.com/cdluc3/dmptool/wiki">{t("github")}</ExternalLink>
                  </li>
                  <li>
                    <ExternalLink href="https://blog.dmptool.org">{t("blog")}</ExternalLink>
                  </li>
                  <li>
                    <ExternalLink href="https://www.cdlib.org/about/accessibility.html">{t("accessibility")}</ExternalLink>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className={styles["footer-disclaimers"]}>
          <div className={`${styles["dmpui-frontend-container"]} ${styles["dmpui-frontend"]}`}>
            <div className={styles["footer-disclaimers-grid"]}>
              <div className={styles["footer-disclaimers-logo"]}>
                <a
                  href="https://cdlib.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Image
                    alt={t("cdlLogoLink")}
                    width="104"
                    height="39"
                    src="/images/logo-cdl.png"
                    priority /*to preload large image */
                  />
                  <span className="hidden-accessibly"> ({Global("opensInNewTab")})</span>
                </a>
              </div>
              <div className={styles["footer-disclaimers-text"]}>
                <p>
                  {t("serviceOf")}
                  <br />
                  {t("copyright", { year: new Date().getFullYear() })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

export default Footer;
