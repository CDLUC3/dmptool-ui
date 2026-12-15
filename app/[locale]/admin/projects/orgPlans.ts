import {
  AllProjectsQuery,
  PlanStatus,
  PlanVisibility,
} from "@/generated/graphql";

// TODO(api): remove the relatedWorksPendingCount addition once the API has the field and AllProjects selects it (#657 Gap 8)
export type OrgProject = NonNullable<
  NonNullable<NonNullable<AllProjectsQuery["allProjects"]>["items"]>[number]
> & { relatedWorksPendingCount?: number | null };

export interface OrgPlanRow {
  id: number;
  title: string;
  projectId: number;
  projectTitle: string;
  templateTitle: string;
  owner: string;
  status: PlanStatus | null;
  visibility: PlanVisibility | null;
  isPublished: boolean;
  featured: boolean;
  feedbackRequested: boolean;
  dmpId: string | null;
  // Milliseconds since the epoch, or 0 when the API sent no usable date
  modifiedTime: number;
}

// A published plan is shown as Published whatever its PlanStatus is
export const PUBLISHED = "PUBLISHED";
export type OrgPlanDisplayStatus = PlanStatus | typeof PUBLISHED;

export type UpdatedWithin = "any" | "30d" | "3m" | "1y";
export type FeaturedFilter = "" | "featured" | "notFeatured" | "notEligible";

export interface OrgPlanFilters {
  term: string;
  template: string;
  status: OrgPlanDisplayStatus | "";
  visibility: PlanVisibility | "";
  featured: FeaturedFilter;
  updatedWithin: UpdatedWithin;
}

export const DEFAULT_ORG_PLAN_FILTERS: OrgPlanFilters = {
  term: "",
  template: "",
  status: "",
  visibility: "",
  featured: "",
  updatedWithin: "any",
};

export type OrgPlanSortField = "title" | "template" | "owner" | "status" | "modified" | "featured";
export type OrgPlanSortDirection = "ascending" | "descending";

export interface OrgPlanSort {
  field: OrgPlanSortField;
  direction: OrgPlanSortDirection;
}

export const DEFAULT_ORG_PLAN_SORT: OrgPlanSort = { field: "modified", direction: "descending" };

const DAY_MS = 24 * 60 * 60 * 1000;
const UPDATED_WITHIN_MS: Record<Exclude<UpdatedWithin, "any">, number> = {
  "30d": 30 * DAY_MS,
  "3m": 91 * DAY_MS,
  "1y": 365 * DAY_MS,
};

// The API sends dates either as epoch millis in a string (e.g. "1785236348000") or as a date string
export const parseApiDate = (value: string | number | null | undefined): Date | null => {
  if (value == null || value === "") return null;

  if (typeof value === "number" || /^\d+$/.test(String(value).trim())) {
    const fromEpoch = new Date(Number(value));
    return Number.isNaN(fromEpoch.getTime()) ? null : fromEpoch;
  }

  const fromString = new Date(String(value).replace(/-/g, "/"));
  return Number.isNaN(fromString.getTime()) ? null : fromString;
};

export const planDisplayStatus = (row: OrgPlanRow): OrgPlanDisplayStatus | null =>
  row.isPublished ? PUBLISHED : row.status;

// Only published, public plans can appear on Public Plans, so only they can be featured
export const canFeature = (row: OrgPlanRow): boolean =>
  row.isPublished && row.visibility === PlanVisibility.Public;

// Archived plans are left out, as on the Projects tab
export const toOrgPlanRows = (projects: OrgProject[]): OrgPlanRow[] =>
  projects.flatMap((project) => {
    if (project.id == null) return [];
    return (project.plans ?? []).flatMap((plan) => {
      if (plan?.id == null || plan.status === PlanStatus.Archived) return [];
      return [{
        id: plan.id,
        title: plan.title ?? "",
        projectId: project.id as number,
        projectTitle: project.title ?? "",
        templateTitle: plan.templateTitle?.trim() ?? "",
        owner: plan.createdBy?.trim() ?? "",
        status: plan.status ?? null,
        visibility: plan.visibility ?? null,
        isPublished: Boolean(plan.registered),
        featured: false,
        feedbackRequested: false,
        dmpId: plan.dmpId ?? null,
        modifiedTime: parseApiDate(plan.modified)?.getTime() ?? 0,
      }];
    });
  });

const matchesFeaturedFilter = (row: OrgPlanRow, filter: FeaturedFilter): boolean => {
  switch (filter) {
    case "featured":
      return row.featured;
    case "notFeatured":
      return canFeature(row) && !row.featured;
    case "notEligible":
      return !canFeature(row);
    default:
      return true;
  }
};

export const matchesOrgPlanFilters = (row: OrgPlanRow, filters: OrgPlanFilters, now: number): boolean => {
  if (filters.template && row.templateTitle !== filters.template) return false;
  if (filters.status && planDisplayStatus(row) !== filters.status) return false;
  if (filters.visibility && row.visibility !== filters.visibility) return false;
  if (!matchesFeaturedFilter(row, filters.featured)) return false;
  if (filters.updatedWithin !== "any" && row.modifiedTime < now - UPDATED_WITHIN_MS[filters.updatedWithin]) {
    return false;
  }
  const needle = filters.term.trim().toLowerCase();
  if (!needle) return true;
  return [row.title, row.projectTitle, row.templateTitle, row.owner]
    .some((value) => value.toLowerCase().includes(needle));
};

export const hasActiveOrgPlanFilters = (filters: OrgPlanFilters): boolean =>
  Boolean(
    filters.term.trim() ||
    filters.template ||
    filters.status ||
    filters.visibility ||
    filters.featured ||
    filters.updatedWithin !== "any"
  );

const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

export const templateTitles = (rows: OrgPlanRow[]): string[] =>
  Array.from(new Set(rows.map((row) => row.templateTitle).filter(Boolean))).sort(compareText);

// Featured first, then plans that could be featured, then plans that can't be yet
const featuredRank = (row: OrgPlanRow) => (row.featured ? 2 : canFeature(row) ? 1 : 0);

const COMPARATORS: Record<OrgPlanSortField, (a: OrgPlanRow, b: OrgPlanRow) => number> = {
  title: (a, b) => compareText(a.title, b.title),
  template: (a, b) => compareText(a.templateTitle, b.templateTitle),
  owner: (a, b) => compareText(a.owner, b.owner),
  status: (a, b) =>
    compareText(planDisplayStatus(a) ?? "", planDisplayStatus(b) ?? "") ||
    compareText(a.visibility ?? "", b.visibility ?? ""),
  modified: (a, b) => a.modifiedTime - b.modifiedTime,
  featured: (a, b) => featuredRank(a) - featuredRank(b),
};

// Ties fall back to the most recently updated
export const sortOrgPlanRows = (rows: OrgPlanRow[], { field, direction }: OrgPlanSort): OrgPlanRow[] => {
  const sign = direction === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) =>
    sign * COMPARATORS[field](a, b) || b.modifiedTime - a.modifiedTime || a.id - b.id
  );
};
