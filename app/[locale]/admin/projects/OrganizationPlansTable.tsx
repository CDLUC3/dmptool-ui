"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button, Checkbox } from "react-aria-components";
import Papa from "papaparse";

// GraphQL
import { PlanStatus, PlanVisibility } from "@/generated/graphql";

// Components
import { FormInput, FormSelect } from "@/components/Form";
import { DmpTable, DmpTableColumnSet } from "@/components/Table";
import Pagination from "@/components/Pagination";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/index";
import {
  DEFAULT_ORG_PLAN_FILTERS,
  DEFAULT_ORG_PLAN_SORT,
  FeaturedFilter,
  OrgPlanDisplayStatus,
  OrgPlanFilters,
  OrgPlanRow,
  OrgPlanSort,
  OrgPlanSortField,
  PUBLISHED,
  UpdatedWithin,
  canFeature,
  hasActiveOrgPlanFilters,
  matchesOrgPlanFilters,
  planDisplayStatus,
  sortOrgPlanRows,
  templateTitles,
} from "./orgPlans";
import styles from "./OrganizationProjectsListPage.module.scss";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: OrgPlanDisplayStatus[] = [PlanStatus.Draft, PlanStatus.Complete, PUBLISHED];
const VISIBILITY_OPTIONS = [PlanVisibility.Public, PlanVisibility.Organizational, PlanVisibility.Private];
const FEATURED_OPTIONS: Exclude<FeaturedFilter, "">[] = ["featured", "notFeatured", "notEligible"];
const UPDATED_WITHIN_OPTIONS: UpdatedWithin[] = ["any", "30d", "3m", "1y"];

const STATUS_CLASS: Record<OrgPlanDisplayStatus, string> = {
  [PlanStatus.Draft]: styles.planStatusDraft,
  [PlanStatus.Complete]: styles.planStatusComplete,
  [PlanStatus.Archived]: styles.planStatusArchived,
  [PUBLISHED]: styles.planStatusPublished,
};

const SORT_FIELDS: OrgPlanSortField[] = ["title", "template", "owner", "status", "modified", "featured"];
const isSortField = (value: string): value is OrgPlanSortField =>
  (SORT_FIELDS as string[]).includes(value);

interface OrganizationPlansTableProps {
  plans: OrgPlanRow[];
  onFeaturedChange: (plan: OrgPlanRow, featured: boolean) => void;
}

const OrganizationPlansTable: React.FC<OrganizationPlansTableProps> = ({ plans, onFeaturedChange }) => {
  const formatter = useFormatter();
  const t = useTranslations("OrganizationProjects.plans");
  const PlanStatusLabels = useTranslations("ProjectOverview.planStatus");
  const ProjectOverview = useTranslations("ProjectOverview");
  const Global = useTranslations("Global");

  const [filters, setFilters] = useState<OrgPlanFilters>(DEFAULT_ORG_PLAN_FILTERS);
  const [sort, setSort] = useState<OrgPlanSort>(DEFAULT_ORG_PLAN_SORT);
  const [currentPage, setCurrentPage] = useState(1);

  const templates = useMemo(() => templateTitles(plans), [plans]);

  const filteredPlans = useMemo(() => {
    const now = Date.now();
    return sortOrgPlanRows(plans.filter((row) => matchesOrgPlanFilters(row, filters, now)), sort);
  }, [plans, filters, sort]);

  const totalPages = Math.ceil(filteredPlans.length / PAGE_SIZE);
  const firstIndex = (currentPage - 1) * PAGE_SIZE;
  const pagePlans = filteredPlans.slice(firstIndex, firstIndex + PAGE_SIZE);

  const formatModified = (time: number) =>
    time ? formatter.dateTime(new Date(time), { year: "numeric", month: "short", day: "numeric" }) : "";

  const planTitle = (row: OrgPlanRow) => row.title || ProjectOverview("plan");
  const planHref = (row: OrgPlanRow) =>
    routePath("projects.dmp.show", { projectId: String(row.projectId), dmpId: String(row.id) });
  const statusLabel = (status: OrgPlanDisplayStatus) =>
    status === PUBLISHED ? t("published") : PlanStatusLabels(status);
  const yesNo = (value: boolean) => Global(value ? "form.yesLabel" : "form.noLabel");

  const columns = useMemo<DmpTableColumnSet>(() => [
    { id: "title", name: t("columns.plan"), isRowHeader: true, allowsSorting: true, direction: "" as const },
    { id: "template", name: t("columns.template"), allowsSorting: true, direction: "" as const },
    { id: "owner", name: t("columns.owner"), allowsSorting: true, direction: "" as const },
    { id: "status", name: t("columns.status"), allowsSorting: true, direction: "" as const },
    { id: "modified", name: t("columns.lastUpdated"), allowsSorting: true, noWrap: true, direction: DEFAULT_ORG_PLAN_SORT.direction },
    { id: "featured", name: t("columns.featured"), allowsSorting: true, direction: "" as const },
  ], [t]);

  const renderFeatured = (row: OrgPlanRow) => {
    if (canFeature(row)) {
      return (
        <Checkbox
          className={`react-aria-Checkbox ${styles.featuredCheckbox}`}
          aria-label={t("featureCheckbox", { title: planTitle(row) })}
          isSelected={row.featured}
          onChange={(isSelected) => onFeaturedChange(row, isSelected)}
        >
          <div className="checkbox">
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <polyline points="1 9 7 14 15 4" />
            </svg>
          </div>
        </Checkbox>
      );
    }
    return (
      <Link href={planHref(row)} className={styles.featureHint}>
        {row.isPublished ? t("featureHint.makePublic") : t("featureHint.publish")}
      </Link>
    );
  };

  const rows = pagePlans.map((row) => {
    const status = planDisplayStatus(row);
    return {
      id: row.id,
      title: (
        <div className={styles.planCell}>
          <Link href={planHref(row)}>{planTitle(row)}</Link>
          {row.feedbackRequested && <span className={styles.feedbackBadge}>{t("feedbackRequested")}</span>}
          <span className={styles.planProject}>{t("projectLabel", { title: row.projectTitle })}</span>
        </div>
      ),
      template: <span className={styles.cappedText}>{row.templateTitle}</span>,
      owner: <span className={styles.cappedText}>{row.owner}</span>,
      status: (
        <div className={styles.statusCell}>
          {status && <span className={`${styles.planStatus} ${STATUS_CLASS[status]}`}>{statusLabel(status)}</span>}
          {row.visibility && <span>{t(`visibility.${row.visibility}`)}</span>}
        </div>
      ),
      modified: formatModified(row.modifiedTime),
      featured: renderFeatured(row),
    };
  });

  const updateFilters = (changes: Partial<OrgPlanFilters>) => {
    setFilters((prev) => ({ ...prev, ...changes }));
    setCurrentPage(1);
  };

  const clearFilters = () => updateFilters(DEFAULT_ORG_PLAN_FILTERS);

  const handleSortChange = (newColumns: DmpTableColumnSet) => {
    const active = Array.from(newColumns).find((col) => col.allowsSorting && col.direction);
    if (!active?.direction || !isSortField(active.id)) return;
    setSort({ field: active.id, direction: active.direction });
    setCurrentPage(1);
  };

  // TODO(api): built in the browser from the loaded plans until there's an export API call (#657 Gap 11)
  const handleDownload = () => {
    const csvRows = filteredPlans.map((row) => {
      const status = planDisplayStatus(row);
      return {
        [t("columns.plan")]: planTitle(row),
        [t("columns.project")]: row.projectTitle,
        [t("columns.template")]: row.templateTitle,
        [t("columns.owner")]: row.owner,
        [t("columns.status")]: status ? statusLabel(status) : "",
        [t("columns.visibility")]: row.visibility ? t(`visibility.${row.visibility}`) : "",
        [t("columns.lastUpdated")]: formatModified(row.modifiedTime),
        [t("columns.featured")]: yesNo(row.featured),
        [t("columns.feedbackRequested")]: yesNo(row.feedbackRequested),
        [t("columns.dmpId")]: row.dmpId ?? "",
      };
    });
    const csv = Papa.unparse(csvRows, { header: true });
    // The byte order mark tells Excel the file is UTF-8
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `organization-plans-${new Date().toISOString().slice(0, 10)}.csv`;
    // Safari only downloads from links that are in the document
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (plans.length === 0) {
    return <p className={styles.emptyState}>{t("noPlans")}</p>;
  }

  return (
    <>
      <div className={styles.planFilters} role="search">
        <FormInput
          name="planSearch"
          type="search"
          label={t("searchLabel")}
          description={t("searchHelp")}
          value={filters.term}
          onChange={(e) => updateFilters({ term: e.target.value })}
          className={styles.planSearch}
        />
        <FormSelect
          label={t("templateLabel")}
          name="planTemplateFilter"
          items={[
            { id: "", name: t("allTemplates") },
            ...templates.map((template) => ({ id: template, name: template })),
          ]}
          selectedKey={filters.template}
          onChange={(value) => updateFilters({ template: value })}
          selectClasses={styles.planFilterSelect}
        />
        <FormSelect
          label={t("statusLabel")}
          name="planStatusFilter"
          items={[
            { id: "", name: t("all") },
            ...STATUS_OPTIONS.map((status) => ({ id: status, name: statusLabel(status) })),
          ]}
          selectedKey={filters.status}
          onChange={(value) => updateFilters({ status: value as OrgPlanDisplayStatus | "" })}
          selectClasses={styles.planFilterSelect}
        />
        <FormSelect
          label={t("visibilityLabel")}
          name="planVisibilityFilter"
          items={[
            { id: "", name: t("all") },
            ...VISIBILITY_OPTIONS.map((visibility) => ({ id: visibility, name: t(`visibility.${visibility}`) })),
          ]}
          selectedKey={filters.visibility}
          onChange={(value) => updateFilters({ visibility: value as PlanVisibility | "" })}
          selectClasses={styles.planFilterSelect}
        />
        <FormSelect
          label={t("featuredLabel")}
          name="planFeaturedFilter"
          items={[
            { id: "", name: t("all") },
            ...FEATURED_OPTIONS.map((option) => ({ id: option, name: t(`featuredFilter.${option}`) })),
          ]}
          selectedKey={filters.featured}
          onChange={(value) => updateFilters({ featured: value as FeaturedFilter })}
          selectClasses={styles.planFilterSelect}
        />
        <FormSelect
          label={t("updatedLabel")}
          name="planUpdatedFilter"
          items={UPDATED_WITHIN_OPTIONS.map((option) => ({ id: option, name: t(`updatedWithin.${option}`) }))}
          selectedKey={filters.updatedWithin}
          onChange={(value) => updateFilters({ updatedWithin: value as UpdatedWithin })}
          selectClasses={styles.planFilterSelect}
        />
        <Button
          className={`secondary ${styles.downloadButton}`}
          onPress={handleDownload}
          isDisabled={filteredPlans.length === 0}
        >
          {t("downloadCsv")}
        </Button>
      </div>

      <div className={styles.resultsBar}>
        <p className={styles.resultsCount} aria-live="polite">
          {t("resultsCount", {
            start: filteredPlans.length === 0 ? 0 : firstIndex + 1,
            end: firstIndex + pagePlans.length,
            total: filteredPlans.length,
          })}
        </p>
        {hasActiveOrgPlanFilters(filters) && (
          <Button className="link" onPress={clearFilters}>
            {t("clearFilters")}
          </Button>
        )}
      </div>

      {filteredPlans.length === 0 ? (
        <p className={styles.emptyState}>{t("noMatches")}</p>
      ) : (
        <>
          <div className={styles.plansTableScroll}>
            <DmpTable
              label={t("tableLabel")}
              className={styles.plansTable}
              columnData={columns}
              rowData={rows}
              onDmpSortChange={handleSortChange}
            />
          </div>
          {totalPages > 1 && (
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

export default OrganizationPlansTable;
