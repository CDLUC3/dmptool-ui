import React from "react";
import { useFormatter, useTranslations } from "next-intl";

// Components
import TransitionLink from "@/components/TransitionLink";

// Utils and other
import { routePath } from "@/utils/routes";
import styles from "./HomeStats.module.scss";

export interface SiteStats {
  users: number;
  institutions: number;
  plans: number;
}

export interface HomeStatsProps {
  stats: SiteStats;
}

const HomeStats: React.FC<HomeStatsProps> = ({ stats }) => {
  const t = useTranslations("HomePage.stats");
  const format = useFormatter();

  const items = [
    { id: "users", count: stats.users, label: t("users") },
    {
      id: "institutions",
      count: stats.institutions,
      label: <TransitionLink href={routePath("app.publicOrgs")}>{t("institutions")}</TransitionLink>,
    },
    { id: "plans", count: stats.plans, label: t("plans") },
  ];

  return (
    <section className={styles.stats}>
      <h2 className={styles.heading}>{t("heading")}</h2>
      <p className={styles.description}>{t("description")}</p>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.id} className={styles.item}>
            <span className={styles.count}>{format.number(item.count)}</span>
            <span className={styles.label}>{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default HomeStats;
