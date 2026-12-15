"use client";

import React from "react";
import { useTranslations } from "next-intl";

// Components
import Loading from "@/components/Loading";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";
import { useFormatDateWithMonth } from "@/hooks/useFormatDate";
import { AttentionItem } from "./attentionItems";
import styles from "./NeedsAttention.module.scss";

export interface NeedsAttentionProps {
  /** Newest first, already limited to the number to show */
  items: AttentionItem[];
  /** How many items need attention in all, when that's more than are shown */
  totalCount?: number;
  isLoading?: boolean;
}

const NeedsAttention: React.FC<NeedsAttentionProps> = ({ items, totalCount = items.length, isLoading = false }) => {
  const t = useTranslations("Admin.needsAttention");
  const Global = useTranslations("Global");
  const formatDate = useFormatDateWithMonth();

  const renderContent = () => {
    if (isLoading) {
      return <Loading variant="inline" message={Global("messaging.loading")} />;
    }
    if (items.length === 0) {
      return <p className={styles.empty}>{t("empty")}</p>;
    }
    return (
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption className="hidden-accessibly">{t("tableLabel")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("columns.title")}</th>
              <th scope="col">{t("columns.from")}</th>
              <th scope="col">{t("columns.date")}</th>
              <th scope="col" className={styles.actionColumn}>{t("columns.action")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.key}>
                <td className={styles.titleCell}>
                  <span className={styles.type}>{t(`types.${item.kind}`)}</span>
                  {item.titleHref ? <Link href={item.titleHref}>{item.title}</Link> : item.title}
                </td>
                <td>{item.from}</td>
                <td className={styles.dateCell}>{item.date ? formatDate(String(item.date)) : ""}</td>
                <td className={styles.actionColumn}>
                  {item.reviewHref && (
                    <Link href={item.reviewHref} className={styles.review}>
                      {t("review")}
                      {item.title && <span className="hidden-accessibly">: {item.title}</span>}
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <section className={styles.section} aria-labelledby="needs-attention-heading">
      <h2 id="needs-attention-heading">{t("heading")}</h2>
      <div className={styles.panel}>
        <p className={styles.intro}>{t("intro")}</p>
        {renderContent()}
        <div className={styles.footer}>
          {!isLoading && items.length > 0 && (
            <span>
              {totalCount > items.length
                ? t("showingOf", { count: items.length, total: totalCount })
                : t("showing", { count: items.length })}
            </span>
          )}
          <Link href={routePath("admin.notifications")} className={styles.allLink}>
            {t("allNotifications")}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NeedsAttention;
