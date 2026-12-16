"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { Button } from "react-aria-components";

// GraphQL
import { AffiliationSubHeaderMenuDocument, AffiliationSubHeaderMenuQuery, MeDocument } from "@/generated/graphql";

// Components
import ExternalLink from "@/components/ExternalLink";
import { DmpIcon } from "@/components/Icons";

// Utils and other
import { useAuthContext } from "@/context/AuthContext";
import { handleApolloError } from "@/utils/index";
import styles from "./subHeader.module.scss";

export type SubHeaderOrganization = NonNullable<AffiliationSubHeaderMenuQuery["affiliationByURI"]>;

export interface SubHeaderBarProps {
  organization: SubHeaderOrganization;
}

const DESKTOP_VISIBLE_ITEMS = 3;

const isWebUrl = (url?: string | null): url is string => !!url && /^https?:\/\//i.test(url.trim());

export function SubHeaderBar({ organization }: SubHeaderBarProps) {
  const t = useTranslations("SubHeader");
  const Global = useTranslations("Global");
  const primaryListId = useId();
  const overflowListId = useId();
  const barRef = useRef<HTMLElement>(null);
  const linksToFocus = useRef<HTMLAnchorElement[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (isExpanded) {
      linksToFocus.current[0]?.focus();
      linksToFocus.current = [];
    }
  }, [isExpanded]);

  // The API builds logoURI from the CDN base even when there is no logo, so logoName decides
  const logoURI = organization.logoName ? organization.logoURI : null;
  const links = (organization.subHeaderLinks ?? []).filter((link) => isWebUrl(link.url));
  const contactEmail = organization.contactEmail?.trim();

  if (!logoURI && links.length === 0 && !contactEmail) {
    return null;
  }

  const itemCount = links.length + (contactEmail ? 1 : 0);
  const visibleLinkCount = DESKTOP_VISIBLE_ITEMS - (contactEmail ? 1 : 0);
  const desktopHiddenCount = itemCount > DESKTOP_VISIBLE_ITEMS + 1 ? links.length - visibleLinkCount : 0;
  const isMobileCollapsible = itemCount > 1;

  const primaryLinks = desktopHiddenCount > 0 ? links.slice(0, visibleLinkCount) : links;
  const overflowLinks = desktopHiddenCount > 0 ? links.slice(visibleLinkCount) : [];
  const hasToggle = isMobileCollapsible || desktopHiddenCount > 0;

  const toggleLinks = () => {
    if (!isExpanded && barRef.current) {
      // Which links are hidden depends on the breakpoint, so move focus to the first one being revealed
      linksToFocus.current = Array.from(barRef.current.querySelectorAll<HTMLAnchorElement>("ul a")).filter(
        (link) => link.getClientRects().length === 0
      );
    }
    setIsExpanded(!isExpanded);
  };

  const barClasses = [
    styles.cSubheaderInner,
    isExpanded ? styles.expanded : styles.collapsed,
    isMobileCollapsible ? styles.mobileCollapsible : "",
  ].join(" ");

  const renderLink = (link: (typeof links)[number], index: number) => {
    const text = link.text?.trim() || link.url;
    return (
      <li key={link.id ?? index}>
        <ExternalLink
          href={link.url.trim()}
          className={styles.link}
          title={text}
        >
          <span className={styles.linkText}>{text}</span>
        </ExternalLink>
      </li>
    );
  };

  const toggleLabels = [
    { className: styles.labelMobile, isActive: true, text: t("linksToggle", { count: itemCount }) },
    ...(desktopHiddenCount > 0
      ? [
          {
            className: styles.labelDesktop,
            isActive: !isExpanded,
            text: (
              <>
                {t("more")}
                <span className="hidden-accessibly"> ({t("hiddenLinks", { count: desktopHiddenCount })})</span>
              </>
            ),
          },
          { className: styles.labelDesktop, isActive: isExpanded, text: t("less") },
        ]
      : []),
  ];

  const orgName = organization.displayName;
  const brand = logoURI ? (
    <img
      src={logoURI}
      alt={t("logoAlt", { name: orgName })}
      className={styles.logo}
    />
  ) : (
    <span
      className={styles.orgName}
      title={orgName}
    >
      {organization.displayAbbreviation?.trim() || orgName}
    </span>
  );

  return (
    <div className={styles.cSubheader}>
      <nav
        ref={barRef}
        className={barClasses}
        aria-label={t("navLabel", { name: orgName })}
      >
        {isWebUrl(organization.homepage) ? (
          <a
            className={styles.cLogoOrg}
            href={organization.homepage.trim()}
            target="_blank"
            rel="noopener noreferrer"
          >
            {brand}
            <span className="hidden-accessibly"> ({Global("opensInNewTab")})</span>
          </a>
        ) : (
          <div className={styles.cLogoOrg}>{brand}</div>
        )}

        {itemCount > 0 && (
          <ul
            id={primaryListId}
            className={`${styles.cLinksOrg} ${styles.primaryLinks}`}
          >
            {primaryLinks.map(renderLink)}

            {contactEmail && (
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className={styles.link}
                  title={contactEmail}
                >
                  <span className={styles.linkText}>{organization.contactName?.trim() || contactEmail}</span>
                  <DmpIcon
                    icon="mail"
                    fill="currentColor"
                    classes={styles.linkIcon}
                  />
                  <span className="hidden-accessibly"> ({t("emailLinkHint")})</span>
                </a>
              </li>
            )}
          </ul>
        )}

        {overflowLinks.length > 0 && (
          <ul
            id={overflowListId}
            className={`${styles.cLinksOrg} ${styles.overflowLinks}`}
          >
            {overflowLinks.map((link, index) => renderLink(link, visibleLinkCount + index))}
          </ul>
        )}

        {hasToggle && (
          <Button
            className={`${styles.toggle} ${desktopHiddenCount > 0 ? "" : styles.toggleMobileOnly}`}
            aria-expanded={isExpanded}
            aria-controls={overflowLinks.length > 0 ? `${primaryListId} ${overflowListId}` : primaryListId}
            onPress={toggleLinks}
          >
            <span className={styles.toggleLabels}>
              {toggleLabels.map(({ className, isActive, text }, index) => (
                <span
                  key={index}
                  className={`${className} ${isActive ? "" : styles.labelInactive}`}
                >
                  {text}
                </span>
              ))}
            </span>
            <DmpIcon
              icon="keyboard_arrow_down"
              fill="currentColor"
              classes={styles.toggleIcon}
            />
          </Button>
        )}
      </nav>
    </div>
  );
}

function SubHeader() {
  const { isAuthenticated } = useAuthContext();

  const { data: meData } = useQuery(MeDocument, { skip: !isAuthenticated });
  const affiliationURI = meData?.me?.affiliation?.uri;
  const { data, error } = useQuery(AffiliationSubHeaderMenuDocument, {
    variables: { uri: affiliationURI ?? "" },
    skip: !isAuthenticated || !affiliationURI,
  });

  useEffect(() => {
    if (error) {
      handleApolloError(error, "SubHeader.affiliationSubHeaderMenu");
    }
  }, [error]);

  const organization = data?.affiliationByURI;
  if (!isAuthenticated || !organization) {
    return null;
  }

  return <SubHeaderBar organization={organization} />;
}

export default SubHeader;
