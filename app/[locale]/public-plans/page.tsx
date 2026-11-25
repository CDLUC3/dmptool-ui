'use client'

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@apollo/client/react";
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Form,
  Link,
} from "react-aria-components";

// GraphQL
import {
  PublicPlanSearchOptions,
  PublicPlansSearchDocument,
} from "@/generated/graphql";

// Components
import { ContentContainer, LayoutContainer } from "@/components/Container";
import ErrorMessages from "@/components/ErrorMessages";
import { DmpIcon } from "@/components/Icons";
import { FormInput, FormSelect } from "@/components/Form";
import Loading from "@/components/Loading";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import FacetSection, { FacetOption } from "./FacetSection";
import PublicPlanCard from "./PublicPlanCard";

// Utils and other
import { handleApolloError, routePath } from "@/utils/index";
import styles from "./publicPlans.module.scss";

const LIMIT = 20;

// The sorts that the publicPlansSearch resolver accepts
const SORT_OPTIONS = [
  { id: "featured", labelKey: "featured" },
  { id: "created,desc", labelKey: "newest" },
  { id: "created,asc", labelKey: "oldest" },
  { id: "title,asc", labelKey: "titleAsc" },
] as const;
type SortValue = typeof SORT_OPTIONS[number]["id"];

type FacetKey = "funderIds" | "affiliationIds" | "languages" | "subjects";

// The sidebar's facet sections, in display order. Only the first one starts expanded
const FACET_SECTIONS: { key: FacetKey; labelKey: string }[] = [
  { key: "funderIds", labelKey: "funder" },
  { key: "affiliationIds", labelKey: "institution" },
  { key: "languages", labelKey: "language" },
  { key: "subjects", labelKey: "subject" },
];

type SelectedFacets = Record<FacetKey, string[]>;

const NO_FACETS: SelectedFacets = {
  funderIds: [],
  affiliationIds: [],
  languages: [],
  subjects: [],
};

// The facets only list values found in the current results, so a checked value can drop out of them
// (e.g. after checking a second funder). Add it back, with a count of 0, so it can still be unchecked.
const withSelectedOptions = (
  options: FacetOption[],
  selected: string[],
  knownNames: Map<string, string>
): FacetOption[] => {
  const missing = selected
    .filter((id) => !options.some((option) => option.id === id))
    .map((id) => ({ id, name: knownNames.get(id) ?? id, count: 0 }));
  return [...options, ...missing];
};

const PublicPlansPage: React.FC = () => {
  const t = useTranslations("PublicPlans");
  const Global = useTranslations("Global");
  const errorRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const facetNamesRef = useRef<Map<string, string>>(new Map());

  const [errors, setErrors] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFacets, setSelectedFacets] = useState<SelectedFacets>(NO_FACETS);
  const [sort, setSort] = useState<SortValue>("featured");
  const [currentPage, setCurrentPage] = useState(1);

  const options: PublicPlanSearchOptions = {
    offset: (currentPage - 1) * LIMIT,
    limit: LIMIT,
    sort,
    ...(searchTerm ? { query: searchTerm } : {}),
    ...Object.fromEntries(
      Object.entries(selectedFacets).filter(([, ids]) => ids.length > 0)
    ),
  };

  const { data, previousData, loading, error } = useQuery(PublicPlansSearchDocument, {
    variables: { options },
  });

  useEffect(() => {
    if (!error) return;
    const { wasRealError } = handleApolloError(error, "PublicPlansPage.publicPlansSearch");
    if (wasRealError) setErrors([t("messages.errors.loadFailed")]);
  }, [error, t]);

  // Keep showing the previous results while a new search, filter, sort or page loads, so the list
  // doesn't flash to a spinner and keyboard focus isn't lost
  const results = (data ?? previousData)?.publicPlansSearch;
  const isInitialLoad = loading && !results;
  const isRefreshing = loading && !!results;
  const plans = results?.items ?? [];
  const totalCount = results?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / LIMIT);
  const filterCount = Object.values(selectedFacets).reduce((sum, ids) => sum + ids.length, 0);
  const hasCriteria = searchTerm !== "" || filterCount > 0;
  const hasNoPlans = !!results && !loading && totalCount === 0 && !hasCriteria;

  // Remember facet names, so a checked value that drops out of the facets keeps its label
  useEffect(() => {
    if (!results) return;
    Object.values(results.facets).forEach((facetList) => {
      if (!Array.isArray(facetList)) return;
      facetList.forEach((facet) => facetNamesRef.current.set(facet.id, facet.name));
    });
  }, [results]);

  const goToFirstPage = () => setCurrentPage(1);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSearchTerm(searchInput.trim());
    goToFirstPage();
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
    goToFirstPage();
    searchInputRef.current?.focus();
  };

  const handleFacetChange = (key: FacetKey, ids: string[]) => {
    setSelectedFacets((prev) => ({ ...prev, [key]: ids }));
    goToFirstPage();
  };

  const handleClearFilters = () => {
    setSelectedFacets(NO_FACETS);
    goToFirstPage();
  };

  const handleSortChange = (value: string) => {
    const option = SORT_OPTIONS.find((opt) => opt.id === value);
    if (!option) return;
    setSort(option.id);
    goToFirstPage();
  };

  const handlePageClick = (page: number) => {
    setCurrentPage(page);
    resultsHeadingRef.current?.focus();
  };

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        showBackButton={false}
        className={styles.pageHeader}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath("app.home")}>{Global("breadcrumbs.home")}</Link></Breadcrumb>
            <Breadcrumb>{t("title")}</Breadcrumb>
          </Breadcrumbs>
        }
      />
      <ErrorMessages errors={errors} ref={errorRef} />

      <LayoutContainer>
        <ContentContainer>
          {isInitialLoad && <Loading message={Global("messaging.loading")} />}

          {hasNoPlans && <p className={styles.emptyState}>{t("noPlans")}</p>}

          {results && !hasNoPlans && (
            <div className={styles.publicPlansLayout}>
              <aside className={styles.filters} aria-labelledby="find-a-plan-heading">
                <h2 id="find-a-plan-heading" className={styles.filtersHeading}>
                  {t("findAPlan")}
                </h2>

                <div className={styles.filtersBody}>
                  <Form role="search" className={styles.searchForm} onSubmit={handleSearch}>
                    <div className={styles.searchRow}>
                      <FormInput
                        ref={searchInputRef}
                        name="search"
                        type="search"
                        label={t("search.label")}
                        ariaDescribedBy="public-plans-search-help"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        className={styles.searchInput}
                      />
                      <Button
                        type="submit"
                        className={styles.searchButton}
                        aria-label={t("search.submit")}
                        isDisabled={isRefreshing}
                      >
                        <DmpIcon icon="search" fill="currentColor" />
                      </Button>
                    </div>
                    <p id="public-plans-search-help" className={styles.searchMessage}>
                      {t("search.help")}
                    </p>
                    {searchTerm && (
                      <p className={styles.searchMessage}>
                        {t("search.showingResultsFor", { term: searchTerm })}
                      </p>
                    )}
                    <Button
                      className="secondary"
                      onPress={handleClearSearch}
                      isDisabled={searchInput === "" && searchTerm === ""}
                    >
                      {t("clearSearch")}
                    </Button>
                  </Form>

                  {FACET_SECTIONS.map(({ key, labelKey }, index) => (
                    <FacetSection
                      key={key}
                      id={`facet-${key}`}
                      label={t(`facets.${labelKey}`)}
                      options={withSelectedOptions(
                        results.facets[key],
                        selectedFacets[key],
                        facetNamesRef.current
                      )}
                      selected={selectedFacets[key]}
                      onChange={(ids) => handleFacetChange(key, ids)}
                      defaultExpanded={index === 0}
                    />
                  ))}

                  <div className={styles.filterSummary}>
                    <span>{t("filtersApplied", { count: filterCount })}</span>
                    <Button
                      className="secondary"
                      onPress={handleClearFilters}
                      isDisabled={filterCount === 0}
                    >
                      {t("clearFilters")}
                    </Button>
                  </div>
                </div>
              </aside>

              <section className={styles.results} aria-labelledby="plans-heading">
                <div className={styles.resultsHeader}>
                  <h2 id="plans-heading" ref={resultsHeadingRef} tabIndex={-1}>
                    {t("plans", { count: totalCount })}
                  </h2>
                  <FormSelect
                    label={t("sort.label")}
                    name="sort"
                    items={SORT_OPTIONS.map((opt) => ({
                      id: opt.id,
                      name: t(`sort.options.${opt.labelKey}`),
                    }))}
                    selectedKey={sort}
                    onChange={handleSortChange}
                    selectClasses={styles.sortSelect}
                  />
                </div>

                <div className={styles.resultsBody}>
                  <p className="hidden-accessibly" aria-live="polite">
                    {isRefreshing
                      ? Global("messaging.loading")
                      : t("resultsAnnouncement", { count: totalCount })}
                  </p>

                  <div
                    className={isRefreshing ? styles.refreshing : undefined}
                    aria-busy={isRefreshing}
                  >
                    {plans.length === 0 ? (
                      <div className={styles.emptyState}>
                        <p>{t("noResults")}</p>
                        <p>{t("noResultsHint")}</p>
                      </div>
                    ) : (
                      <>
                        <div className={styles.planList} role="list" aria-label={t("plansList")}>
                          {plans.map((plan) => (
                            <PublicPlanCard key={plan.planId ?? plan.dmpId} plan={plan} />
                          ))}
                        </div>

                        {totalPages > 1 && (
                          <div className={styles.paginationWrapper}>
                            <Pagination
                              currentPage={currentPage}
                              totalPages={totalPages}
                              hasPreviousPage={currentPage > 1}
                              hasNextPage={currentPage < totalPages}
                              handlePageClick={handlePageClick}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </ContentContainer>
      </LayoutContainer>
    </>
  );
};

export default PublicPlansPage;
