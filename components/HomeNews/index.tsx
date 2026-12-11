import React from "react";
import { useTranslations } from "next-intl";

// Components
import ExternalLink from "@/components/ExternalLink";

// Utils and other
import { useFormatDateWithMonth } from "@/hooks/useFormatDate";
import styles from "./HomeNews.module.scss";

export const BLOG_URL = "https://blog.dmptool.org/";

export interface BlogPost {
  title: string;
  url: string;
  author: string;
  /** Publication date as YYYY-MM-DD */
  publishedAt: string;
}

export interface HomeNewsProps {
  posts: BlogPost[];
  imageUrl: string;
}

const HomeNews: React.FC<HomeNewsProps> = ({ posts, imageUrl }) => {
  const t = useTranslations("HomePage.news");
  const formatDate = useFormatDateWithMonth();

  return (
    <section className={styles.news}>
      <div className={styles.header}>
        <h2 className={styles.heading}>{t("heading")}</h2>
        <ExternalLink href={BLOG_URL} className={styles.blogLink}>
          {t("visitBlog")}
        </ExternalLink>
      </div>

      {posts.length > 0 && (
        <ul className={styles.list}>
          {posts.map((post, index) => (
            <li key={post.url} className={styles.card}>
              <div className={styles.imageWrapper}>
                <img src={imageUrl} alt="" className={styles.image} loading="lazy" />
                {index === 0 && <span className={styles.newRelease}>{t("newRelease")}</span>}
              </div>
              <div className={styles.text}>
                <h3 className={styles.title}>{post.title}</h3>
                <div className={styles.footer}>
                  <p className={styles.meta}>
                    {t.rich("postedOn", {
                      date: formatDate(post.publishedAt),
                      time: (chunks) => <time dateTime={post.publishedAt}>{chunks}</time>,
                    })}
                    <br />
                    {t("byAuthor", { author: post.author })}
                  </p>
                  <ExternalLink href={post.url} className={styles.readMore}>
                    {t.rich("readMore", {
                      title: post.title,
                      hidden: (chunks) => <span className="hidden-accessibly">{chunks}</span>,
                    })}
                  </ExternalLink>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default HomeNews;
