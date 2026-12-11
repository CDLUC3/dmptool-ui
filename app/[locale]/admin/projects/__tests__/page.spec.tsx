import React from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { useFormatter, useTranslations } from "next-intl";
import { AllProjectsDocument } from "@/generated/graphql";
import { mockScrollIntoView, mockScrollTo } from "@/__mocks__/common";
import OrganizationProjectsPage from "../page";
// TEMP-657-STUB
import { updatePlanFeaturedStub } from "../orgPlansTempStub";

expect.extend(toHaveNoViolations);

// TEMP-657-STUB: rows pass through untouched so these tests only see what the API sends
jest.mock("../orgPlansTempStub", () => ({
  withStubbedPlanFields: (rows: unknown) => rows,
  updatePlanFeaturedStub: jest.fn(),
}));
const mockUpdatePlanFeatured = updatePlanFeaturedStub as jest.Mock;

const mockToastAdd = jest.fn();
jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock("next-intl", () => ({
  useFormatter: jest.fn(),
  useTranslations: jest.fn(),
}));

// The projects list has its own tests and queries
jest.mock("../OrganizationProjectsList", () => ({
  __esModule: true,
  default: () => <p>Projects list</p>,
}));

const projectPage = (cursor: string | null, nextCursor: string | null, items: unknown[]) => ({
  request: {
    query: AllProjectsDocument,
    variables: {
      paginationOptions: { type: "CURSOR", limit: 100, ...(cursor ? { cursor } : {}) },
    },
  },
  result: { data: { allProjects: { totalCount: null, nextCursor, items } } },
});

const project = (id: number, plans: unknown[]) => ({
  __typename: "ProjectSearchResult",
  id,
  title: `Project ${id}`,
  myAccessLevel: null,
  startDate: null,
  endDate: null,
  modified: null,
  relatedWorksCount: 0,
  fundings: [],
  members: [],
  collaborators: [],
  errors: null,
  plans,
});

const plan = (id: number, status = "DRAFT", overrides: Record<string, unknown> = {}) => ({
  __typename: "PlanSearchResult",
  id,
  title: `Plan ${id}`,
  dmpId: null,
  status,
  visibility: "PRIVATE",
  registered: null,
  templateTitle: null,
  createdBy: "Jennifer Frost",
  modified: "1785236348000",
  ...overrides,
});

// Plan 12 is published and public, so it can be featured
const featurablePlan = plan(12, "COMPLETE", { visibility: "PUBLIC", registered: "2026-11-01 10:00:00" });

const twoPageMocks = [
  projectPage(null, "c1", [project(1, [plan(11), featurablePlan]), project(2, [plan(21, "ARCHIVED")])]),
  // Project 2 comes back again on the next page; it is only counted once
  projectPage("c1", null, [project(2, [plan(21, "ARCHIVED")]), project(3, [plan(31)]), { ...project(4, []), id: null }]),
];

const renderPage = (mocks: unknown[]) =>
  render(
    <MockedProvider mocks={mocks as React.ComponentProps<typeof MockedProvider>["mocks"]}>
      <OrganizationProjectsPage />
    </MockedProvider>
  );

describe("OrganizationProjectsPage", () => {
  beforeEach(() => {
    mockToastAdd.mockClear();
    mockUpdatePlanFeatured.mockReset();
    HTMLElement.prototype.scrollIntoView = mockScrollIntoView;
    mockScrollTo();
    window.history.replaceState(null, "", "/en-US/admin/projects");
    (useFormatter as jest.Mock).mockReturnValue({
      dateTime: jest.fn((date: Date) => date.toISOString()),
    });
    (useTranslations as jest.Mock).mockImplementation((namespace: string) =>
      (key: string, values?: Record<string, unknown>) =>
        values ? `${namespace}.${key} ${JSON.stringify(values)}` : `${namespace}.${key}`
    );
  });

  it("loads every page of projects and lists their plans in the Plans tab", async () => {
    renderPage(twoPageMocks);

    expect(screen.getByRole("heading", { level: 1, name: "OrganizationProjects.title" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Global.breadcrumbs.home" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Global.breadcrumbs.admin" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "OrganizationProjects.tabs.plans" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Global.messaging.loading")).toBeInTheDocument();

    // Archived plans are left out
    expect(await screen.findByRole("tab", { name: 'OrganizationProjects.tabs.plansWithCount {"count":3}' }))
      .toBeInTheDocument();
    expect(screen.getByRole("tab", { name: 'OrganizationProjects.tabs.projectsWithCount {"count":3}' }))
      .toBeInTheDocument();

    const plansPanel = screen.getByRole("tabpanel");
    expect(within(plansPanel).getByRole("heading", { level: 2, name: "OrganizationProjects.tabs.plansHeading" }))
      .toBeInTheDocument();
    expect(within(plansPanel).getByRole("link", { name: "Plan 11" })).toBeInTheDocument();
    expect(within(plansPanel).getByRole("link", { name: "Plan 12" })).toBeInTheDocument();
    expect(within(plansPanel).getByRole("link", { name: "Plan 31" })).toBeInTheDocument();
    expect(within(plansPanel).queryByRole("link", { name: "Plan 21" })).not.toBeInTheDocument();
    expect(screen.queryByText("Global.messaging.loading")).not.toBeInTheDocument();
    expect(screen.queryByText(/plans.truncated/)).not.toBeInTheDocument();
  });

  it("switches to the Projects tab and records it in the URL", async () => {
    renderPage(twoPageMocks);
    await screen.findByRole("tab", { name: /plansWithCount/ });

    await userEvent.click(screen.getByRole("tab", { name: /projectsWithCount/ }));

    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("heading", { name: "OrganizationProjects.tabs.projectsHeading" })).toBeInTheDocument();
    expect(within(panel).getByText("Projects list")).toBeInTheDocument();
    expect(window.location.hash).toBe("#projects");

    await userEvent.click(screen.getByRole("tab", { name: /plansWithCount/ }));
    expect(window.location.hash).toBe("#plans");
    expect(within(screen.getByRole("tabpanel")).getByRole("link", { name: "Plan 11" })).toBeInTheDocument();
  });

  it("opens the tab named in the URL hash", async () => {
    window.history.replaceState(null, "", "/en-US/admin/projects#projects");
    renderPage(twoPageMocks);

    expect(screen.getByRole("tab", { name: "OrganizationProjects.tabs.projects" })).toHaveAttribute("aria-selected", "true");
    await screen.findByRole("tab", { name: /plansWithCount/ });

    act(() => {
      window.history.replaceState(null, "", "/en-US/admin/projects#plans");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(screen.getByRole("tab", { name: /plansWithCount/ })).toHaveAttribute("aria-selected", "true");

    act(() => {
      window.history.replaceState(null, "", "/en-US/admin/projects#unknown");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(screen.getByRole("tab", { name: /plansWithCount/ })).toHaveAttribute("aria-selected", "true");
  });

  it("says when the plans only cover part of the organization's projects", async () => {
    const mocks = Array.from({ length: 20 }, (_, page) =>
      projectPage(page === 0 ? null : `c${page}`, `c${page + 1}`, [project(page + 1, [plan(page + 1)])])
    );
    renderPage(mocks);

    expect(await screen.findByText('OrganizationProjects.plans.truncated {"count":20}')).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: 'OrganizationProjects.tabs.plansWithCount {"count":20}' })).toBeInTheDocument();
  });

  it("stops loading when the API returns the same cursor again", async () => {
    renderPage([projectPage(null, "c1", [project(1, [plan(11)])]), projectPage("c1", "c1", [project(2, [plan(21)])])]);

    expect(await screen.findByRole("tab", { name: 'OrganizationProjects.tabs.plansWithCount {"count":2}' }))
      .toBeInTheDocument();
    expect(screen.queryByText(/plans.truncated/)).not.toBeInTheDocument();
  });

  it("shows an error when the plans cannot be loaded", async () => {
    renderPage([
      {
        request: { query: AllProjectsDocument, variables: { paginationOptions: { type: "CURSOR", limit: 100 } } },
        error: new Error("Network error"),
      },
    ]);

    await waitFor(() => {
      expect(screen.getByTestId("error-messages")).toHaveTextContent(
        "OrganizationProjects.messages.errors.errorRetrievingPlans"
      );
    });
    expect(screen.queryByText("Global.messaging.loading")).not.toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "OrganizationProjects.tabs.plans" })).toBeInTheDocument();
  });

  describe("featuring a plan", () => {
    const checkboxName = 'OrganizationProjects.plans.featureCheckbox {"title":"Plan 12"}';
    const featureResult = (errors: Record<string, string | null> = {}) => ({
      data: { updatePlan: { id: 12, featured: true, errors: { general: null, featured: null, ...errors } } },
    });

    it("saves the change and confirms it", async () => {
      mockUpdatePlanFeatured.mockResolvedValue(featureResult());
      renderPage(twoPageMocks);

      await userEvent.click(await screen.findByRole("checkbox", { name: checkboxName }));

      expect(mockUpdatePlanFeatured).toHaveBeenCalledWith({ variables: { planId: 12, featured: true } });
      await waitFor(() => {
        expect(mockToastAdd).toHaveBeenCalledWith(
          'OrganizationProjects.plans.messages.featured {"title":"Plan 12"}',
          { type: "success" }
        );
      });
      expect(screen.getByRole("checkbox", { name: checkboxName })).toBeChecked();

      mockUpdatePlanFeatured.mockResolvedValue(featureResult());
      await userEvent.click(screen.getByRole("checkbox", { name: checkboxName }));
      await waitFor(() => {
        expect(mockToastAdd).toHaveBeenCalledWith(
          'OrganizationProjects.plans.messages.unfeatured {"title":"Plan 12"}',
          { type: "success" }
        );
      });
      expect(screen.getByRole("checkbox", { name: checkboxName })).not.toBeChecked();
    });

    it("puts the checkbox back and shows the API's message when the save is rejected", async () => {
      mockUpdatePlanFeatured.mockResolvedValue(featureResult({ featured: "Only public plans can be featured" }));
      renderPage(twoPageMocks);

      await userEvent.click(await screen.findByRole("checkbox", { name: checkboxName }));

      await waitFor(() => {
        expect(mockToastAdd).toHaveBeenCalledWith("Only public plans can be featured", { type: "error" });
      });
      expect(screen.getByRole("checkbox", { name: checkboxName })).not.toBeChecked();
    });

    it("puts the checkbox back and shows an error when the save fails", async () => {
      mockUpdatePlanFeatured.mockRejectedValue(new Error("Network error"));
      renderPage([
        projectPage(null, null, [project(1, [{ ...featurablePlan, title: null }])]),
      ]);
      const untitledCheckbox = 'OrganizationProjects.plans.featureCheckbox {"title":"ProjectOverview.plan"}';

      await userEvent.click(await screen.findByRole("checkbox", { name: untitledCheckbox }));

      await waitFor(() => {
        expect(mockToastAdd).toHaveBeenCalledWith(
          'OrganizationProjects.plans.messages.featureFailed {"title":"ProjectOverview.plan"}',
          { type: "error" }
        );
      });
      expect(screen.getByRole("checkbox", { name: untitledCheckbox })).not.toBeChecked();
    });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderPage(twoPageMocks);
    await screen.findByRole("tab", { name: /plansWithCount/ });
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
