'use client'

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Button,
  Checkbox,
  CheckboxGroup,
  Disclosure,
  DisclosurePanel,
  Heading,
} from "react-aria-components";

// Components
import { DmpIcon } from "@/components/Icons";

import styles from "./publicPlans.module.scss";

// The number of facet options shown before the "Show more" button
export const VISIBLE_FACET_COUNT = 5;

export interface FacetOption {
  id: string;
  name: string;
  count: number;
}

export interface FacetSectionProps {
  id: string;
  label: string;
  options: FacetOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  defaultExpanded?: boolean;
  isDisabled?: boolean;
}

// A collapsible section of facet options, with a "Show more" button if there are more than VISIBLE_FACET_COUNT options
const FacetSection: React.FC<FacetSectionProps> = ({
  id,
  label,
  options,
  selected,
  onChange,
  defaultExpanded = false,
  isDisabled = false,
}) => {
  const t = useTranslations("PublicPlans.facets");
  const [showAll, setShowAll] = useState(false);
  const listId = `${id}-options`;

  // While collapsed, show the first VISIBLE_FACET_COUNT options plus any checked option further down the
  // list, so the user can see what's checked without opening "Show more"
  const visibleOptions = showAll
    ? options
    : options.filter((option, index) => index < VISIBLE_FACET_COUNT || selected.includes(option.id));
  const hasMore = options.length > VISIBLE_FACET_COUNT;

  return (
    <Disclosure className={styles.facet} defaultExpanded={defaultExpanded} id={id}>
      <Heading level={3} className={styles.facetHeading}>
        <Button slot="trigger" className={styles.facetTrigger}>
          {/* Screen readers get "Funder, 7 options" instead of "Funder (7)", so the count has a meaning */}
          <span aria-hidden="true">{t("heading", { label, count: options.length })}</span>
          <span className="hidden-accessibly">{t("headingLabel", { label, count: options.length })}</span>
          <DmpIcon
            icon="keyboard_arrow_down"
            width="20px"
            height="20px"
            fill="currentColor"
            className={styles.facetIcon}
          />
        </Button>
      </Heading>
      <DisclosurePanel className={styles.facetPanel}>
        {options.length === 0 ? (
          <p className={styles.facetEmpty}>{t("none")}</p>
        ) : (
          <>
            <CheckboxGroup
              id={listId}
              aria-label={label}
              value={selected}
              onChange={onChange}
              isDisabled={isDisabled}
              className={styles.facetOptions}
            >
              {visibleOptions.map((option) => (
                <Checkbox key={option.id} value={option.id} className={`react-aria-Checkbox ${styles.facetOption}`}>
                  <div className="checkbox">
                    <svg viewBox="0 0 18 18" aria-hidden="true">
                      <polyline points="1 9 7 14 15 4" />
                    </svg>
                  </div>
                  {/* The name wraps within the space left by the box; the count stays right-aligned.
                      Screen readers get "Funder 1, 10 plans" instead of "Funder 1 (10)" */}
                  <span className={styles.facetOptionLabel} aria-hidden="true">{option.name}</span>{" "}
                  <span className={styles.facetOptionCount} aria-hidden="true">
                    {t("count", { count: option.count })}
                  </span>
                  <span className="hidden-accessibly">
                    {t("optionLabel", { name: option.name, count: option.count })}
                  </span>
                </Checkbox>
              ))}
            </CheckboxGroup>
            {hasMore && (
              <Button
                className={`link ${styles.showMore}`}
                aria-controls={listId}
                onPress={() => setShowAll((prev) => !prev)}
              >
                {showAll ? t("showLess") : t("showMore")}
              </Button>
            )}
          </>
        )}
      </DisclosurePanel>
    </Disclosure>
  );
};

export default FacetSection;
