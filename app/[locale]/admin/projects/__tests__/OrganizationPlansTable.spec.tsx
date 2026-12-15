import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import Papa from "papaparse";
import { useFormatter, useTranslations } from "next-intl";
import { PlanStatus, PlanVisibility } from "@/generated/graphql";
import OrganizationPlansTable from "../OrganizationPlansTable";
import { OrgPlanRow } from "../orgPlans";

expect.extend(toHaveNoViolations);

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock("next-intl", () => ({
  useFormatter: jest.fn(),
  useTranslations: jest.fn(),
}));

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;
const NSF = "NSF-GEN: Generic";
const NIH = "NIH-Default DMSP";

// Twelve plans, one more than fits on a page. Plan 1 is the most recently updated.
// Plans 1-4 are published, and of those only 1 and 2 are public, so only they can be featured
const plans: OrgPlanRow[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: `Plan ${String(i + 1).padStart(2, "0")}`,
  projectId: 100 + i,
  projectTitle: i === 0 ? "Kelp forest project" : `Project ${i + 1}`,
  templateTitle: i % 3 === 0 ? NSF : NIH,
  owner: i % 2 === 0 ? "Jennifer Frost" : "Daniel Kim",
  status: i < 5 ? PlanStatus.Complete : PlanStatus.Draft,
  visibility: i < 2 ? PlanVisibility.Public : PlanVisibility.Private,
  isPublished: i < 4,
  featured: i === 0,
  feedbackRequested: i === 5,
  dmpId: i === 0 ? "https://doi.org/10.1/abc" : null,
  modifiedTime: NOW - i * 20 * DAY,
}));

const PUBLISHED_LABEL = "OrganizationProjects.plans.published";

// The table rows, without the header row
const bodyRows = () => screen.getAllByRole("row").slice(1);
const firstCellTexts = () => bodyRows().map((row) => within(row).getAllByRole("link")[0].textContent);

const chooseOption = async (selectLabel: RegExp, optionName: string) => {
  await userEvent.click(screen.getByRole("button", { name: selectLabel }));
  await userEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: optionName }));
};

const renderTable = (rows: OrgPlanRow[] = plans, onFeaturedChange = jest.fn()) =>
  render(<OrganizationPlansTable plans={rows} onFeaturedChange={onFeaturedChange} />);

describe("OrganizationPlansTable", () => {
  beforeEach(() => {
    (useFormatter as jest.Mock).mockReturnValue({
      dateTime: jest.fn((date: Date) => `date-${date.getTime()}`),
    });
    (useTranslations as jest.Mock).mockImplementation((namespace: string) =>
      (key: string, values?: Record<string, unknown>) =>
        values ? `${namespace}.${key} ${JSON.stringify(values)}` : `${namespace}.${key}`
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows the first page of plans, most recently updated first", () => {
    renderTable();

    expect(screen.getByRole("grid", { name: "OrganizationProjects.plans.tableLabel" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "OrganizationProjects.plans.columns.plan⇅",
      "OrganizationProjects.plans.columns.template⇅",
      "OrganizationProjects.plans.columns.owner⇅",
      "OrganizationProjects.plans.columns.status⇅",
      "OrganizationProjects.plans.columns.lastUpdated↓",
      "OrganizationProjects.plans.columns.featured⇅",
    ]);
    expect(bodyRows()).toHaveLength(10);
    expect(firstCellTexts()[0]).toBe("Plan 01");

    const firstRow = bodyRows()[0];
    expect(within(firstRow).getByRole("link", { name: "Plan 01" })).toHaveAttribute("href", "/projects/100/dmp/1");
    expect(within(firstRow).getByText('OrganizationProjects.plans.projectLabel {"title":"Kelp forest project"}')).toBeInTheDocument();
    expect(within(firstRow).getByText(NSF)).toBeInTheDocument();
    expect(within(firstRow).getByText("Jennifer Frost")).toBeInTheDocument();
    expect(within(firstRow).getByText(PUBLISHED_LABEL)).toBeInTheDocument();
    expect(within(firstRow).getByText("OrganizationProjects.plans.visibility.PUBLIC")).toBeInTheDocument();
    expect(within(firstRow).getByText(`date-${NOW}`)).toBeInTheDocument();

    // Plan 5 is complete but not published
    expect(within(bodyRows()[4]).getByText("ProjectOverview.planStatus.COMPLETE")).toBeInTheDocument();

    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":1,"end":10,"total":12}')).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "OrganizationProjects.plans.clearFilters" })).not.toBeInTheDocument();
  });

  it("flags plans with feedback requested", () => {
    renderTable();

    expect(within(bodyRows()[5]).getByText("OrganizationProjects.plans.feedbackRequested")).toBeInTheDocument();
    expect(screen.getAllByText("OrganizationProjects.plans.feedbackRequested")).toHaveLength(1);
  });

  it("lets published, public plans be featured and says what the others need", async () => {
    const onFeaturedChange = jest.fn();
    renderTable(plans, onFeaturedChange);

    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    const featured = screen.getByRole("checkbox", { name: 'OrganizationProjects.plans.featureCheckbox {"title":"Plan 01"}' });
    const notFeatured = screen.getByRole("checkbox", { name: 'OrganizationProjects.plans.featureCheckbox {"title":"Plan 02"}' });
    expect(featured).toBeChecked();
    expect(notFeatured).not.toBeChecked();

    await userEvent.click(featured);
    expect(onFeaturedChange).toHaveBeenLastCalledWith(plans[0], false);
    await userEvent.click(notFeatured);
    expect(onFeaturedChange).toHaveBeenLastCalledWith(plans[1], true);

    // Plan 3 is published but private; plan 5 isn't published
    expect(within(bodyRows()[2]).getByRole("link", { name: "OrganizationProjects.plans.featureHint.makePublic" }))
      .toHaveAttribute("href", "/projects/102/dmp/3");
    expect(within(bodyRows()[4]).getByRole("link", { name: "OrganizationProjects.plans.featureHint.publish" }))
      .toHaveAttribute("href", "/projects/104/dmp/5");
  });

  it("falls back to a generic name for untitled plans and leaves out missing status and dates", () => {
    renderTable([{ ...plans[0], title: "", status: null, visibility: null, isPublished: false, modifiedTime: 0 }]);

    const row = bodyRows()[0];
    expect(within(row).getByRole("link", { name: "ProjectOverview.plan" })).toBeInTheDocument();
    expect(within(row).queryByText(/planStatus|plans.published/)).not.toBeInTheDocument();
    expect(within(row).queryByText(/date-/)).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Global.labels.pagination" })).not.toBeInTheDocument();
  });

  it("moves between pages", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("button", { name: "Global.labels.nextPage" }));

    expect(firstCellTexts()).toEqual(["Plan 11", "Plan 12"]);
    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":11,"end":12,"total":12}')).toBeInTheDocument();
  });

  it("sorts by a column when its header is pressed, and reverses on a second press", async () => {
    renderTable();
    await userEvent.click(screen.getByRole("button", { name: "Global.labels.nextPage" }));

    await userEvent.click(screen.getByRole("columnheader", { name: /columns.owner/ }));
    // Sorting goes back to the first page
    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":1,"end":10,"total":12}')).toBeInTheDocument();
    expect(within(bodyRows()[0]).getByText("Daniel Kim")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("columnheader", { name: /columns.owner/ }));
    expect(within(bodyRows()[0]).getByText("Jennifer Frost")).toBeInTheDocument();
  });

  it("sorts by template and by featured", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("columnheader", { name: /columns.template/ }));
    expect(firstCellTexts()[0]).toBe("Plan 02");

    await userEvent.click(screen.getByRole("columnheader", { name: /columns.featured/ }));
    expect(firstCellTexts()[0]).toBe("Plan 03");
    await userEvent.click(screen.getByRole("columnheader", { name: /columns.featured/ }));
    expect(firstCellTexts().slice(0, 2)).toEqual(["Plan 01", "Plan 02"]);
  });

  it("filters by search term and clears the filters", async () => {
    renderTable();

    await userEvent.type(screen.getByRole("searchbox", { name: "OrganizationProjects.plans.searchLabel" }), "kelp");

    expect(firstCellTexts()).toEqual(["Plan 01"]);
    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":1,"end":1,"total":1}')).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "OrganizationProjects.plans.clearFilters" }));

    expect(bodyRows()).toHaveLength(10);
    expect(screen.getByRole("searchbox", { name: "OrganizationProjects.plans.searchLabel" })).toHaveValue("");
  });

  it("filters by template", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("button", { name: /plans.templateLabel/ }));
    expect(within(screen.getByRole("listbox")).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "OrganizationProjects.plans.allTemplates",
      NIH,
      NSF,
    ]);
    await userEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: NSF }));

    expect(firstCellTexts()).toEqual(["Plan 01", "Plan 04", "Plan 07", "Plan 10"]);
  });

  it("filters by featured", async () => {
    renderTable();

    await chooseOption(/plans.featuredLabel/, "OrganizationProjects.plans.featuredFilter.featured");
    expect(firstCellTexts()).toEqual(["Plan 01"]);

    await chooseOption(/plans.featuredLabel/, "OrganizationProjects.plans.featuredFilter.notFeatured");
    expect(firstCellTexts()).toEqual(["Plan 02"]);

    await chooseOption(/plans.featuredLabel/, "OrganizationProjects.plans.featuredFilter.notEligible");
    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":1,"end":10,"total":10}')).toBeInTheDocument();
    expect(firstCellTexts()[0]).toBe("Plan 03");
  });

  it("filters by status, visibility and last updated", async () => {
    renderTable();

    await chooseOption(/plans.statusLabel/, PUBLISHED_LABEL);
    expect(firstCellTexts()).toEqual(["Plan 01", "Plan 02", "Plan 03", "Plan 04"]);

    await chooseOption(/plans.visibilityLabel/, "OrganizationProjects.plans.visibility.PUBLIC");
    expect(firstCellTexts()).toEqual(["Plan 01", "Plan 02"]);

    await chooseOption(/plans.updatedLabel/, "OrganizationProjects.plans.updatedWithin.30d");
    expect(firstCellTexts()).toEqual(["Plan 01", "Plan 02"]);

    await chooseOption(/plans.statusLabel/, "ProjectOverview.planStatus.DRAFT");
    expect(screen.getByText("OrganizationProjects.plans.noMatches")).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByText('OrganizationProjects.plans.resultsCount {"start":0,"end":0,"total":0}')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "OrganizationProjects.plans.downloadCsv" })).toBeDisabled();
  });

  it("downloads the filtered plans, in the current sort order, as a CSV file", async () => {
    const createObjectURL = jest.fn(() => "blob:mock-url");
    const revokeObjectURL = jest.fn();
    global.URL.createObjectURL = createObjectURL;
    global.URL.revokeObjectURL = revokeObjectURL;
    const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const unparse = jest.spyOn(Papa, "unparse");

    renderTable();
    await chooseOption(/plans.statusLabel/, PUBLISHED_LABEL);
    await userEvent.click(screen.getByRole("button", { name: "OrganizationProjects.plans.downloadCsv" }));

    const exported = unparse.mock.calls[0][0] as Record<string, string>[];
    expect(exported).toHaveLength(4);
    expect(exported[0]).toEqual({
      "OrganizationProjects.plans.columns.plan": "Plan 01",
      "OrganizationProjects.plans.columns.project": "Kelp forest project",
      "OrganizationProjects.plans.columns.template": NSF,
      "OrganizationProjects.plans.columns.owner": "Jennifer Frost",
      "OrganizationProjects.plans.columns.status": PUBLISHED_LABEL,
      "OrganizationProjects.plans.columns.visibility": "OrganizationProjects.plans.visibility.PUBLIC",
      "OrganizationProjects.plans.columns.lastUpdated": `date-${NOW}`,
      "OrganizationProjects.plans.columns.featured": "Global.form.yesLabel",
      "OrganizationProjects.plans.columns.feedbackRequested": "Global.form.noLabel",
      "OrganizationProjects.plans.columns.dmpId": "https://doi.org/10.1/abc",
    });
    expect(exported[2]["OrganizationProjects.plans.columns.featured"]).toBe("Global.form.noLabel");
    expect(exported[2]["OrganizationProjects.plans.columns.dmpId"]).toBe("");
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("exports empty status and visibility cells for plans without them", async () => {
    global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
    global.URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const unparse = jest.spyOn(Papa, "unparse");

    renderTable([{ ...plans[5], status: null, visibility: null }]);
    await userEvent.click(screen.getByRole("button", { name: "OrganizationProjects.plans.downloadCsv" }));

    const exported = unparse.mock.calls[0][0] as Record<string, string>[];
    expect(exported[0]["OrganizationProjects.plans.columns.status"]).toBe("");
    expect(exported[0]["OrganizationProjects.plans.columns.visibility"]).toBe("");
    expect(exported[0]["OrganizationProjects.plans.columns.feedbackRequested"]).toBe("Global.form.yesLabel");
  });

  it("shows a message when the organization has no plans", () => {
    renderTable([]);

    expect(screen.getByText("OrganizationProjects.plans.noPlans")).toBeInTheDocument();
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderTable();
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
