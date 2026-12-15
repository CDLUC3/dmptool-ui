import { PlanStatus, PlanVisibility } from "@/generated/graphql";
import {
  DEFAULT_ORG_PLAN_FILTERS,
  OrgPlanRow,
  OrgProject,
  PUBLISHED,
  canFeature,
  hasActiveOrgPlanFilters,
  matchesOrgPlanFilters,
  parseApiDate,
  planDisplayStatus,
  sortOrgPlanRows,
  templateTitles,
  toOrgPlanRows,
} from "../orgPlans";

const NOW = new Date("2026-12-11T12:00:00Z").getTime();
const DAY = 24 * 60 * 60 * 1000;

const row = (overrides: Partial<OrgPlanRow>): OrgPlanRow => ({
  id: 1,
  title: "Plan",
  projectId: 1,
  projectTitle: "Project",
  templateTitle: "Template",
  owner: "Owner",
  status: PlanStatus.Draft,
  visibility: PlanVisibility.Private,
  isPublished: false,
  featured: false,
  feedbackRequested: false,
  dmpId: null,
  modifiedTime: NOW,
  ...overrides,
});

const publicPublished = { isPublished: true, visibility: PlanVisibility.Public };

describe("parseApiDate", () => {
  it("parses epoch millis sent as a string or number", () => {
    expect(parseApiDate("1785236348000")?.getTime()).toBe(1785236348000);
    expect(parseApiDate(1785236348000)?.getTime()).toBe(1785236348000);
  });

  it("parses date strings", () => {
    expect(parseApiDate("2026-12-01")?.getFullYear()).toBe(2026);
  });

  it("returns null for missing or invalid values", () => {
    expect(parseApiDate(null)).toBeNull();
    expect(parseApiDate(undefined)).toBeNull();
    expect(parseApiDate("")).toBeNull();
    expect(parseApiDate("not a date")).toBeNull();
    expect(parseApiDate("9".repeat(30))).toBeNull();
  });
});

describe("toOrgPlanRows", () => {
  it("flattens plans across projects and skips archived plans, plans without ids and projects without ids", () => {
    const projects = [
      {
        id: 10,
        title: "Kelp project",
        plans: [
          {
            id: 1,
            title: "Kelp plan",
            status: PlanStatus.Complete,
            visibility: PlanVisibility.Public,
            registered: "2026-11-01 10:00:00",
            templateTitle: " NSF-GEN: Generic ",
            createdBy: " Samuel Okafor ",
            dmpId: "https://doi.org/10.1/abc",
            modified: "1785236348000",
          },
          { id: 2, title: "Old plan", status: PlanStatus.Archived },
          { id: null, title: "No id" },
        ],
      },
      { id: 11, title: null, plans: [{ id: 3, title: null }] },
      { id: null, title: "No id project", plans: [{ id: 4, title: "Orphan" }] },
      { id: 12, title: "No plans", plans: null },
    ] as unknown as OrgProject[];

    expect(toOrgPlanRows(projects)).toEqual([
      {
        id: 1,
        title: "Kelp plan",
        projectId: 10,
        projectTitle: "Kelp project",
        templateTitle: "NSF-GEN: Generic",
        owner: "Samuel Okafor",
        status: PlanStatus.Complete,
        visibility: PlanVisibility.Public,
        isPublished: true,
        featured: false,
        feedbackRequested: false,
        dmpId: "https://doi.org/10.1/abc",
        modifiedTime: 1785236348000,
      },
      {
        id: 3,
        title: "",
        projectId: 11,
        projectTitle: "",
        templateTitle: "",
        owner: "",
        status: null,
        visibility: null,
        isPublished: false,
        featured: false,
        feedbackRequested: false,
        dmpId: null,
        modifiedTime: 0,
      },
    ]);
  });
});

describe("planDisplayStatus and canFeature", () => {
  it("shows published plans as Published, whatever their status", () => {
    expect(planDisplayStatus(row({ status: PlanStatus.Draft, isPublished: true }))).toBe(PUBLISHED);
    expect(planDisplayStatus(row({ status: PlanStatus.Complete }))).toBe(PlanStatus.Complete);
    expect(planDisplayStatus(row({ status: null }))).toBeNull();
  });

  it("only lets published, public plans be featured", () => {
    expect(canFeature(row(publicPublished))).toBe(true);
    expect(canFeature(row({ isPublished: true, visibility: PlanVisibility.Organizational }))).toBe(false);
    expect(canFeature(row({ isPublished: false, visibility: PlanVisibility.Public }))).toBe(false);
  });
});

describe("matchesOrgPlanFilters", () => {
  it("matches everything with the default filters", () => {
    expect(matchesOrgPlanFilters(row({}), DEFAULT_ORG_PLAN_FILTERS, NOW)).toBe(true);
  });

  it("searches the plan title, project title, template and owner, ignoring case", () => {
    const plan = row({ title: "Coral plan", projectTitle: "Reef project", templateTitle: "NSF-GEN", owner: "Grace Chen" });
    const search = (term: string) => matchesOrgPlanFilters(plan, { ...DEFAULT_ORG_PLAN_FILTERS, term }, NOW);
    expect(search("CORAL")).toBe(true);
    expect(search("reef")).toBe(true);
    expect(search("nsf")).toBe(true);
    expect(search("grace")).toBe(true);
    expect(search("  ")).toBe(true);
    expect(search("kelp")).toBe(false);
  });

  it("filters by template, status and visibility", () => {
    const plan = row({ status: PlanStatus.Complete, visibility: PlanVisibility.Public, templateTitle: "NIH" });
    const matches = (changes: Partial<typeof DEFAULT_ORG_PLAN_FILTERS>) =>
      matchesOrgPlanFilters(plan, { ...DEFAULT_ORG_PLAN_FILTERS, ...changes }, NOW);
    expect(matches({ template: "NIH" })).toBe(true);
    expect(matches({ template: "NSF" })).toBe(false);
    expect(matches({ status: PlanStatus.Complete })).toBe(true);
    expect(matches({ status: PlanStatus.Draft })).toBe(false);
    expect(matches({ status: PUBLISHED })).toBe(false);
    expect(matches({ visibility: PlanVisibility.Public })).toBe(true);
    expect(matches({ visibility: PlanVisibility.Private })).toBe(false);
  });

  it("filters published plans by the Published status", () => {
    const plan = row({ status: PlanStatus.Complete, isPublished: true });
    expect(matchesOrgPlanFilters(plan, { ...DEFAULT_ORG_PLAN_FILTERS, status: PUBLISHED }, NOW)).toBe(true);
    expect(matchesOrgPlanFilters(plan, { ...DEFAULT_ORG_PLAN_FILTERS, status: PlanStatus.Complete }, NOW)).toBe(false);
  });

  it("filters by whether the plan is featured or could be", () => {
    const featured = row({ ...publicPublished, featured: true });
    const featurable = row(publicPublished);
    const ineligible = row({});
    const featuredFilter = (plan: OrgPlanRow, filter: "featured" | "notFeatured" | "notEligible") =>
      matchesOrgPlanFilters(plan, { ...DEFAULT_ORG_PLAN_FILTERS, featured: filter }, NOW);

    expect([featured, featurable, ineligible].map((plan) => featuredFilter(plan, "featured"))).toEqual([true, false, false]);
    expect([featured, featurable, ineligible].map((plan) => featuredFilter(plan, "notFeatured"))).toEqual([false, true, false]);
    expect([featured, featurable, ineligible].map((plan) => featuredFilter(plan, "notEligible"))).toEqual([false, false, true]);
  });

  it("filters by how recently the plan was updated", () => {
    const within = (modifiedTime: number, updatedWithin: "30d" | "3m" | "1y") =>
      matchesOrgPlanFilters(row({ modifiedTime }), { ...DEFAULT_ORG_PLAN_FILTERS, updatedWithin }, NOW);
    expect(within(NOW - 10 * DAY, "30d")).toBe(true);
    expect(within(NOW - 40 * DAY, "30d")).toBe(false);
    expect(within(NOW - 40 * DAY, "3m")).toBe(true);
    expect(within(NOW - 100 * DAY, "3m")).toBe(false);
    expect(within(NOW - 300 * DAY, "1y")).toBe(true);
    expect(within(0, "1y")).toBe(false);
  });
});

describe("hasActiveOrgPlanFilters", () => {
  it("is false only when no filter is set", () => {
    expect(hasActiveOrgPlanFilters(DEFAULT_ORG_PLAN_FILTERS)).toBe(false);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, term: "  " })).toBe(false);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, term: "kelp" })).toBe(true);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, template: "NIH" })).toBe(true);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, status: PlanStatus.Draft })).toBe(true);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, visibility: PlanVisibility.Public })).toBe(true);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, featured: "featured" })).toBe(true);
    expect(hasActiveOrgPlanFilters({ ...DEFAULT_ORG_PLAN_FILTERS, updatedWithin: "1y" })).toBe(true);
  });
});

describe("templateTitles", () => {
  it("lists each template once, alphabetically, leaving out blanks", () => {
    const rows = [
      row({ templateTitle: "nsf" }),
      row({ templateTitle: "" }),
      row({ templateTitle: "NIH" }),
      row({ templateTitle: "nsf" }),
    ];
    expect(templateTitles(rows)).toEqual(["NIH", "nsf"]);
  });
});

describe("sortOrgPlanRows", () => {
  const rows = [
    row({ id: 1, title: "beta", templateTitle: "NSF", owner: "Zed", status: PlanStatus.Draft, visibility: PlanVisibility.Public, modifiedTime: 200 }),
    row({ id: 2, title: "Alpha", templateTitle: "doe", owner: "amy", status: PlanStatus.Complete, visibility: PlanVisibility.Private, modifiedTime: 300 }),
    row({ id: 3, title: "gamma", templateTitle: "nih", owner: "Bob", status: PlanStatus.Complete, visibility: PlanVisibility.Organizational, modifiedTime: 100 }),
  ];
  const ids = (sorted: OrgPlanRow[]) => sorted.map((r) => r.id);

  it("sorts by title, template and owner without regard to case", () => {
    expect(ids(sortOrgPlanRows(rows, { field: "title", direction: "ascending" }))).toEqual([2, 1, 3]);
    expect(ids(sortOrgPlanRows(rows, { field: "template", direction: "ascending" }))).toEqual([2, 3, 1]);
    expect(ids(sortOrgPlanRows(rows, { field: "owner", direction: "descending" }))).toEqual([1, 3, 2]);
  });

  it("sorts by status, then visibility", () => {
    expect(ids(sortOrgPlanRows(rows, { field: "status", direction: "ascending" }))).toEqual([3, 2, 1]);
  });

  it("sorts published plans by the Published status", () => {
    const withPublished = [...rows, row({ id: 4, status: PlanStatus.Draft, isPublished: true, modifiedTime: 50 })];
    expect(ids(sortOrgPlanRows(withPublished, { field: "status", direction: "ascending" }))).toEqual([3, 2, 1, 4]);
  });

  it("sorts by last updated", () => {
    expect(ids(sortOrgPlanRows(rows, { field: "modified", direction: "descending" }))).toEqual([2, 1, 3]);
    expect(ids(sortOrgPlanRows(rows, { field: "modified", direction: "ascending" }))).toEqual([3, 1, 2]);
  });

  it("sorts featured plans first, then plans that could be featured", () => {
    const featuredRows = [
      row({ id: 1, modifiedTime: 300 }),
      row({ id: 2, ...publicPublished, modifiedTime: 200 }),
      row({ id: 3, ...publicPublished, featured: true, modifiedTime: 100 }),
    ];
    expect(ids(sortOrgPlanRows(featuredRows, { field: "featured", direction: "descending" }))).toEqual([3, 2, 1]);
    expect(ids(sortOrgPlanRows(featuredRows, { field: "featured", direction: "ascending" }))).toEqual([1, 2, 3]);
  });

  it("breaks ties by most recently updated, then id, and leaves the input untouched", () => {
    const tied = [
      row({ id: 5, title: "Same", modifiedTime: 100 }),
      row({ id: 4, title: "Same", modifiedTime: 100 }),
      row({ id: 6, title: "Same", modifiedTime: 200 }),
    ];
    expect(ids(sortOrgPlanRows(tied, { field: "title", direction: "ascending" }))).toEqual([6, 4, 5]);
    expect(ids(tied)).toEqual([5, 4, 6]);
  });
});
