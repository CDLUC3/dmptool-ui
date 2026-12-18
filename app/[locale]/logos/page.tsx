import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";

// Utils and other
import { cdnAssetUrl } from "@/utils/cdn";
import { LogoOrientation, logoFormats, logoVariants } from "./logoFiles";
import styles from "./logos.module.scss";

const orientations: LogoOrientation[] = ["landscape", "portrait"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "LogosPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const LogosPage = async () => {
  const t = await getTranslations("LogosPage");

  return (
    <StaticPage title={t("title")} fullWidth>
      <p className={styles.intro}>{t("p1")}</p>

      {orientations.map((orientation) => (
        <section key={orientation} aria-labelledby={`logos-${orientation}`}>
          <h2 id={`logos-${orientation}`}>{t(`orientations.${orientation}.heading`)}</h2>
          <ul className={`${styles.logos} ${styles[orientation]}`}>
            {logoVariants[orientation].map((variant) => {
              const label = t(`orientations.${orientation}.variants.${variant.id}`);

              return (
                <li key={variant.id} className={styles.logo}>
                  <div className={`${styles.preview} ${variant.isLight ? styles.previewDark : ""}`.trim()}>
                    <img
                      src={cdnAssetUrl(variant.files.PNG)}
                      alt={t("altText", { label })}
                      loading="lazy"
                    />
                  </div>
                  <p className={styles.label}>{label}</p>
                  <ul className={styles.downloads}>
                    {logoFormats.map((format) => (
                      <li key={format}>
                        <a href={cdnAssetUrl(variant.files[format])}>
                          {t.rich("downloadLink", {
                            format,
                            label,
                            context: (chunks) => <span className="hidden-accessibly">{chunks}</span>,
                          })}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </StaticPage>
  );
};

export default LogosPage;
