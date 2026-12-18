import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Link } from "react-aria-components";

import { DmpIcon } from "@/components/Icons";
import styles from "./customizedTemplateListItem.module.scss";
import { CustomizationState, CustomizedTemplatesProps } from '@/app/types';

interface CustomizedTemplateListItemProps {
  item: CustomizedTemplatesProps;
  handleAddCustomization: (item: CustomizedTemplatesProps) => Promise<void>;
}

const BADGE_CLASS: Record<CustomizationState, string> = {
  notCustomized: styles.badgeNotCustomized,
  draft: styles.badgeDraft,
  published: styles.badgePublished,
  unpublishedChanges: styles.badgeUnpublishedChanges,
  hasChanged: styles.badgeHasChanged,
};

function CustomizedTemplateListItem({
  item,
  handleAddCustomization
}: CustomizedTemplateListItemProps) {

  //Localization keys
  const Global = useTranslations("Global");
  const Customizable = useTranslations('CustomizableTemplates');
  // Create unique IDs for ARIA relationships
  const headingId = `${item?.title?.toLowerCase().replace(/\s+/g, "-")}-heading`;

  const actionLabel = (() => {
    switch (item.customizationState) {
      case 'notCustomized':
        return Global("buttons.customize");
      case 'draft':
        return Customizable("actions.continueDraft");
      default:
        return Global("links.update");
    }
  })();
  const isNotCustomized = item.customizationState === 'notCustomized';
  const hasUnpublishedChanges = item.customizationState === 'unpublishedChanges';

  // A customization with unpublished changes still has a live published version, so it shows both
  const badges: { label: string; className: string }[] = [];
  if (hasUnpublishedChanges) {
    badges.push({ label: Customizable("templateStatus.published"), className: BADGE_CLASS.published });
  }
  if (item.customizationStatus) {
    badges.push({
      label: item.customizationStatus,
      className: item.customizationState ? BADGE_CLASS[item.customizationState] : '',
    });
  }

  const lastEdited = item.lastCustomized
    ? Customizable("templateStatus.lastEdited", { date: item.lastCustomized })
    : null;

  return (
    <div
      className={styles.templateItem}
      role="listitem"
      data-testid="template-list-item"
    >
      <div className={styles.templateItemWrapper}>
        <div className={styles.TemplateItemInner}>
          <div className={styles.TemplateItemContent}>
            <div className={styles.funder}>{item.funder}</div>
            <h3
              className={styles.TemplateItemHeading}
              id={headingId}
            >
              {/* A template that hasn't been customized has no customization page yet, so its title creates the
                  customization first, like the action button */}
              <Link
                {...(item.link ? { href: item.link } : { onPress: () => handleAddCustomization(item) })}
                aria-label={`${actionLabel} ${item.title}`}
                className={styles.titleLink}
              >
                {item.title}
              </Link>
            </h3>

            {/**Display customization metadata */}
            <div
              className={styles.metadata}
              data-testid="template-metadata"
            >
              {lastEdited && <span>{lastEdited}</span>}
              {badges.length > 0 && (
                <div className={styles.publishStatus}>
                  <span className={`${styles.badges} ${lastEdited ? styles.separator : ''}`}>
                    <span className="hidden-accessibly">{Customizable("templateStatus.customizationStatus")}:{' '}</span>
                    {badges.map((badge, index) => (
                      <Fragment key={badge.label}>
                        {index > 0 && <span className="hidden-accessibly">, </span>}
                        <span
                          className={`${styles.badge} ${badge.className}`}
                          data-testid="customization-status-badge"
                        >
                          {badge.label}
                        </span>
                      </Fragment>
                    ))}
                  </span>
                  {item.customizationState === 'hasChanged' && (
                    <span className={`${styles.unpublishedChangesIcon} ${styles.warning} icon `}>
                      <DmpIcon icon="warning" />
                    </span>
                  )}
                </div>
              )}
            </div>

            {item.templateModified && (
              <p className={styles.templateModified} data-testid="template-modified">
                {Customizable("templateStatus.templateLastUpdated", { date: item.templateModified })}
              </p>
            )}
          </div>

          <div className={styles.TemplateItemActions}>
            <Link
              aria-label={`${actionLabel} ${item.title}`}
              className={`button-link ${isNotCustomized ? 'secondary' : 'button--primary'}`}
              onPress={() => handleAddCustomization(item)}
            >
              {actionLabel}
            </Link>
          </div>

        </div>
      </div>
    </div >
  );
}

export default CustomizedTemplateListItem;
