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
          <span>{t("heading", { label, count: options.length })}</span>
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
                  {/* The name wraps within the space left by the box; the count stays right-aligned */}
                  <span className={styles.facetOptionLabel}>{option.name}</span>{" "}
                  <span className={styles.facetOptionCount}>{t("count", { count: option.count })}</span>
                </Checkbox>
              ))}
            </CheckboxGroup>
            {hasMore && (
              <Button
                className={`link ${styles.showMore}`}
                aria-controls={listId}
                aria-expanded={showAll}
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
