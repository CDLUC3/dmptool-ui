import React from 'react';
import { useTranslations } from 'next-intl';
import TransitionLink from "@/components/TransitionLink";
import { DmpIcon } from "@/components/Icons";
import styles from './PageLinkCard.module.scss';

export interface PageLinkItem {
  title: string;
  description?: string;
  href: string;
  hasNotification?: boolean;
  notificationCount?: number;
  /** Opens the link in a new tab, for pages outside the DMP Tool */
  isExternal?: boolean;
}

export interface PageLinkSection {
  title: string;
  description?: string;
  items: PageLinkItem[];
}

export type PageLinkCardLayout = "list" | "grid";

interface PageLinkCardProps {
  sections: PageLinkSection[];
  /** "list" stacks the cards; "grid" shows up to three per row on wide screens */
  layout?: PageLinkCardLayout;
}

interface ExternalCardLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: React.ReactNode;
}

const ExternalCardLink: React.FC<ExternalCardLinkProps> = ({ href, children, ...rest }) => {
  const Global = useTranslations("Global");

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="hidden-accessibly"> ({Global("opensInNewTab")})</span>
    </a>
  );
};

const PageLinkCard: React.FC<PageLinkCardProps> = ({ sections, layout = "list" }) => {
  const Global = useTranslations("Global");

  return (
    <div aria-label="Page link sections">
      {sections.map((section, sectionIndex) => (
        <section key={sectionIndex} className={styles.adminSection} aria-labelledby={`section-${sectionIndex}`}>
          <h2 id={`section-${sectionIndex}`}>{section.title}</h2>
          {section.description && <p className={styles.sectionDescription}>{section.description}</p>}
          <div className={`${styles.sectionGrid} ${layout === "grid" ? styles.gridLayout : ""}`}>
            {section.items.map((item, itemIndex) => {
              const CardLink = item.isExternal ? ExternalCardLink : TransitionLink;

              return (
                <CardLink
                  key={itemIndex}
                  href={item.href}
                  className={styles.adminCard}
                  aria-describedby={item.description ? `item-${sectionIndex}-${itemIndex}` : undefined}
                >
                  <div className={styles.cardHeader}>
                    <h3>{item.title}</h3>
                    {item.isExternal && (
                      <DmpIcon icon="external_link" fill="currentColor" classes={styles.externalIcon} />
                    )}
                    {item.hasNotification && (
                      <span className={styles.notificationBadge}>
                        {Global("messaging.newNotifications", { count: item.notificationCount ?? 0 })}
                      </span>
                    )}
                  </div>
                  {item.description && <p id={`item-${sectionIndex}-${itemIndex}`}>{item.description}</p>}
                </CardLink>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};

export default PageLinkCard;
