"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@apollo/client/react";
import { Button } from "react-aria-components";

// GraphQL
import { ParticipatingAffiliationsDocument } from "@/generated/graphql";

// Components
import { FormInput } from "@/components/Form";
import { DmpTable, DmpTableColumnSet, SortDirection } from "@/components/Table";
import Pagination from "@/components/Pagination";
import ErrorMessages from "@/components/ErrorMessages";
import ExternalLink from "@/components/ExternalLink";
import Loading from "@/components/Loading";

// Utils and other
import { handleApolloError } from "@/utils/index";
import styles from "./publicOrgs.module.scss";

const PAGE_SIZE = 10;

// Non-ROR URIs are internal DMP Tool identifiers, not visitable pages
const ROR_PREFIX = "https://ror.org/";

type SortOrder = Exclude<SortDirection, "">;

interface Institution {
  uri: string;
  displayName: string;
}

const normalise = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const ParticipatingInstitutionsTable: React.FC = () => {
  const t = useTranslations("PublicOrgsPage");
  const Global = useTranslations("Global");
  const locale = useLocale();
  const errorRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const [errors, setErrors] = useState<string[]>([]);
  const [term, setTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("ascending");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const { data, loading, error } = useQuery(ParticipatingAffiliationsDocument);

  useEffect(() => {
    if (!error) return;
    const { wasRealError } = handleApolloError(error, "ParticipatingInstitutionsTable.participatingAffiliations");
    if (wasRealError) setErrors([t("messages.errors.loadFailed")]);
  }, [error, t]);

  const institutions = useMemo<Institution[]>(
    () => (data?.participatingAffiliations ?? []).filter((item): item is Institution => item != null),
    [data]
  );

  const filteredInstitutions = useMemo(() => {
    const search = normalise(term.trim());
    const collator = new Intl.Collator(locale, { sensitivity: "base" });
    const direction = sortOrder === "ascending" ? 1 : -1;
    return institutions
      .filter((institution) => normalise(institution.displayName).includes(search))
      .sort((a, b) => collator.compare(a.displayName, b.displayName) * direction);
  }, [institutions, term, sortOrder, locale]);

  const total = filteredInstitutions.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const firstIndex = showAll ? 0 : (currentPage - 1) * PAGE_SIZE;
  const pageInstitutions = showAll
    ? filteredInstitutions
    : filteredInstitutions.slice(firstIndex, firstIndex + PAGE_SIZE);

  const columns: DmpTableColumnSet = [
    { id: "name", name: t("columns.institution"), isRowHeader: true, allowsSorting: true, direction: "ascending" },
  ];

  const rows = pageInstitutions.map((institution) => ({
    id: institution.uri,
    name: institution.uri.startsWith(ROR_PREFIX)
      ? <ExternalLink href={institution.uri}>{institution.displayName}</ExternalLink>
      : institution.displayName,
  }));

  const handleSearchChange = (value: string) => {
    setTerm(value);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    handleSearchChange("");
    searchRef.current?.focus();
  };

  const handleSortChange = (newColumns: DmpTableColumnSet) => {
    const active = Array.from(newColumns).find((col) => col.allowsSorting && col.direction);
    if (!active?.direction) return;
    setSortOrder(active.direction);
    setCurrentPage(1);
  };

  if (loading && !data) {
    return <Loading variant="inline" message={Global("messaging.loading")} />;
  }

  if (errors.length > 0) {
    return <ErrorMessages errors={errors} ref={errorRef} />;
  }

  if (institutions.length === 0) {
    return <p className={styles.emptyState}>{t("noInstitutions")}</p>;
  }

  return (
    <>
      <div className={styles.searchBar} role="search">
        <FormInput
          ref={searchRef}
          name="institutionSearch"
          type="search"
          label={t("searchLabel")}
          description={t("searchHelp")}
          value={term}
          onChange={(e) => handleSearchChange(e.target.value)}
          className={styles.search}
        />
      </div>

      <div className={styles.resultsBar}>
        <p className={styles.resultsCount} aria-live="polite">
          {t("resultsCount", {
            start: total === 0 ? 0 : firstIndex + 1,
            end: firstIndex + pageInstitutions.length,
            total,
          })}
        </p>
        {term && (
          <Button className="link" onPress={handleClearSearch}>
            {t("clearSearch")}
          </Button>
        )}
        {total > PAGE_SIZE && (
          <Button className={`link ${styles.viewToggle}`} onPress={() => setShowAll((prev) => !prev)}>
            {showAll ? t("viewByPage") : t("viewAll")}
          </Button>
        )}
      </div>

      {total === 0 ? (
        <p className={styles.emptyState}>{t("noMatches")}</p>
      ) : (
        <>
          <div className={styles.tableWrapper}>
            <DmpTable
              label={t("title")}
              className={styles.table}
              columnData={columns}
              rowData={rows}
              onDmpSortChange={handleSortChange}
            />
          </div>
          {!showAll && totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              hasPreviousPage={currentPage > 1}
              hasNextPage={currentPage < totalPages}
              handlePageClick={setCurrentPage}
            />
          )}
        </>
      )}
    </>
  );
};

export default ParticipatingInstitutionsTable;
