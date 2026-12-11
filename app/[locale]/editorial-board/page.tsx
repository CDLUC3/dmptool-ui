import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";

// Utils and other
import { cdnAssetUrl } from "@/utils/cdn";
import { editorialBoardMembers } from "./members";
import styles from "./editorialBoard.module.scss";

// Rendered size in px, matching .photo in editorialBoard.module.scss
const PHOTO_SIZE = 96;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "EditorialBoardPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const EditorialBoardPage = async () => {
  const t = await getTranslations("EditorialBoardPage");

  return (
    <StaticPage title={t("title")} fullWidth>
      <p className={styles.intro}>{t("p1")}</p>
      <ul className={styles.members}>
        {editorialBoardMembers.map((member) => (
          <li key={member.id} className={styles.member}>
            <img
              src={cdnAssetUrl(member.photo)}
              alt={t("photoAlt", { name: member.name })}
              width={PHOTO_SIZE}
              height={PHOTO_SIZE}
              className={styles.photo}
              loading="lazy"
            />
            <div>
              <h2 className={styles.name}>{member.name}</h2>
              <p className={styles.title}>{t(`members.${member.id}`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </StaticPage>
  );
};

export default EditorialBoardPage;
