import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { axe, toHaveNoViolations } from "jest-axe";
import { useQuery } from "@apollo/client/react";

import { mockScrollTo } from "@/__mocks__/common";
import messages from "@/messages/en-US/global.json";
import { PublicPlansSearchQuery } from "@/generated/graphql";
import { handleApolloError, logECS } from "@/utils/index";
import PublicPlansPage from "../page";
import { toLandingPath, toLandingSlug } from "../PublicPlanCard";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

jest.mock("@apollo/client/react", () => ({
  useQuery: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() })),
  usePathname: jest.fn(() => "/public-plans"),
}));

jest.mock("@/utils/index", () => ({
  ...jest.requireActual("@/utils/index"),
  handleApolloError: jest.fn(() => ({ wasRealError: true, message: "Network error" })),
  logECS: jest.fn(),
}));

const mockToastAdd = jest.fn();
jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

const mockUseQuery = useQuery as unknown as jest.Mock;

type Results = PublicPlansSearchQuery["publicPlansSearch"];
type Plan = Results["items"][number];

const plan = (id: number, overrides: Partial<Plan> = {}): Plan => ({
  __typename: "PublicPlanSearchResult",
  planId: id,
  projectId: id,
  title: `Plan ${id}`,
  dmpId: `https://doi.org/10.48321/D1PLAN${id}`,
  featured: false,
  created: "2024-06-27T00:00:00Z",
  language: "English",
  languageCode: "eng",
  templateTitle: `Template ${id}`,
  templateOwnerAffiliationName: "NSF",
  ownerName: "Jane Doe",
  ownerAffiliationName: `University ${id}`,
  ...overrides,
});

const facet = (id: string, name: string, count: number) => ({
  __typename: "PublicPlanSearchResultFacet" as const,
  id,
  name,
  count,
});

const funderFacets = Array.from({ length: 7 }, (_, i) =>
  facet(`https://ror.org/funder${i + 1}`, `Funder ${i + 1}`, 10 - i)
);

const results = (overrides: Partial<Results> = {}): Results => ({
  __typename: "PublicPlanSearchResults",
  totalCount: 2,
  offset: 0,
  limit: 20,
  items: [
    plan(1, { featured: true, title: "Featured Ocean Plan" }),
    plan(2, { dmpId: null, title: "Unregistered Plan" }),
  ],
  facets: {
    __typename: "PublicPlanSearchResultFacets",
    funderIds: funderFacets,
    affiliationIds: [facet("https://ror.org/ucop", "University of California", 4)],
    languages: [facet("eng", "English", 2)],
    subjects: [facet("12", "Earth Sciences", 1)],
  },
  ...overrides,
});

const mockQuery = (data: Results | undefined, extra: Record<string, unknown> = {}) => {
  mockUseQuery.mockReturnValue({
    data: data ? { publicPlansSearch: data } : undefined,
    previousData: undefined,
    loading: false,
    error: undefined,
    ...extra,
  });
};

// The options sent with the most recent query
const lastOptions = () => mockUseQuery.mock.calls.at(-1)?.[1]?.variables?.options;

const renderPage = () =>
  render(
    <NextIntlClientProvider locale="en-US" messages={messages} timeZone="UTC">
      <PublicPlansPage />
    </NextIntlClientProvider>
  );

describe("PublicPlansPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockScrollTo();
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    mockQuery(results());
  });

  it("should ask for featured plans first, without a search or filters", () => {
    renderPage();
    expect(lastOptions()).toEqual({ offset: 0, limit: 20, sort: "featured" });
  });

  it("should show the page heading, the sidebar and the plan count", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Public Plans" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Find a plan" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Plans (2)" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Find a plan" })).toBeInTheDocument();
  });

  it("should show each plan as a card with its details", () => {
    renderPage();
    const list = screen.getByRole("list", { name: "Public plans" });
    const cards = within(list).getAllByRole("listitem");
    expect(cards).toHaveLength(2);

    const first = within(cards[0]);
    expect(first.getByText("Featured")).toBeInTheDocument();
    // The title downloads the plan's PDF
    expect(first.getByRole("button", { name: "Featured Ocean Plan" }))
      .toHaveAccessibleDescription("Download PDF");
    expect(first.getByText("Template 1")).toBeInTheDocument();
    // The byline is the author followed by their affiliation
    expect(first.getByText("Jane Doe, University 1")).toBeInTheDocument();
    // Only the DMP ID itself links to the landing page; "DMP ID" is a plain label
    expect(first.getByRole("link", { name: "https://doi.org/10.48321/D1PLAN1" }))
      .toHaveAttribute("href", "/dmps/10.48321/D1PLAN1");
    expect(first.getByText("DMP ID").closest("a")).toBeNull();
    expect(first.getByText("Creation date:")).toBeInTheDocument();
    expect(first.getByText("06-27-2024")).toBeInTheDocument();
    expect(first.getByText("Language:")).toBeInTheDocument();
    expect(first.getByText("English")).toBeInTheDocument();
  });

  it("should mark each card as featured or not, so the layout can make room for the badge", () => {
    renderPage();
    const cards = within(screen.getByRole("list", { name: "Public plans" })).getAllByRole("listitem");
    expect(cards[0].querySelector("article")).toHaveAttribute("data-featured", "true");
    expect(cards[1].querySelector("article")).toHaveAttribute("data-featured", "false");
  });

  it("should leave out the byline parts that are missing", () => {
    mockQuery(results({
      totalCount: 2,
      items: [
        plan(1, { ownerName: null, ownerAffiliationName: "University 1" }),
        plan(2, { ownerName: null, ownerAffiliationName: null, templateTitle: null }),
      ],
    }));
    renderPage();
    const cards = within(screen.getByRole("list", { name: "Public plans" })).getAllByRole("listitem");
    expect(within(cards[0]).getByText("University 1")).toBeInTheDocument();
    expect(within(cards[0]).queryByText(/^,/)).not.toBeInTheDocument();
    expect(within(cards[1]).queryByText("Template 2")).not.toBeInTheDocument();
    expect(cards[1].querySelector(".planByline")).toBeNull();
    expect(cards[1].querySelector(".planTemplate")).toBeNull();
  });

  it("shouldn't link a plan or show a DMP ID when the plan isn't registered", () => {
    renderPage();
    const list = screen.getByRole("list", { name: "Public plans" });
    const card = within(within(list).getAllByRole("listitem")[1]);
    expect(card.getByRole("heading", { level: 3, name: "Unregistered Plan" })).toBeInTheDocument();
    expect(card.queryByRole("link")).not.toBeInTheDocument();
    expect(card.queryByRole("button")).not.toBeInTheDocument();
    expect(card.queryByText("DMP ID")).not.toBeInTheDocument();
    expect(card.queryByText("Featured")).not.toBeInTheDocument();
  });

  it("should show the number of options in each facet and starts with only the funders expanded", () => {
    renderPage();
    const funder = screen.getByRole("button", { name: "Funder, 7 options" });
    expect(funder).toHaveAttribute("aria-expanded", "true");
    for (const name of ["Institution, 1 option", "Language, 1 option", "Subject, 1 option"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("should show the first five funders, then the rest after Show more", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getAllByRole("checkbox")).toHaveLength(5);
    expect(screen.getByRole("checkbox", { name: "Funder 5, 6 plans" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Funder 6, 5 plans" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(screen.getByRole("checkbox", { name: "Funder 7, 4 plans" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.queryByRole("checkbox", { name: "Funder 7, 4 plans" })).not.toBeInTheDocument();
  });

  it("should show counts as \"(N)\" but reads them to screen readers as options and plans", () => {
    renderPage();
    const funder = screen.getByRole("button", { name: "Funder, 7 options" });
    const visibleHeading = within(funder).getByText("Funder (7)");
    expect(visibleHeading).toHaveAttribute("aria-hidden", "true");

    const option = screen.getByRole("checkbox", { name: "Funder 1, 10 plans" }).closest("label") as HTMLElement;
    expect(option.querySelector(".facetOptionLabel")).toHaveAttribute("aria-hidden", "true");
    expect(option.querySelector(".facetOptionCount")).toHaveAttribute("aria-hidden", "true");
  });

  it("shouldn't give Show more an aria-expanded state, since its text already changes", async () => {
    const user = userEvent.setup();
    renderPage();
    const showMore = screen.getByRole("button", { name: "Show more" });
    expect(showMore).not.toHaveAttribute("aria-expanded");

    await user.click(showMore);
    expect(screen.getByRole("button", { name: "Show less" })).not.toHaveAttribute("aria-expanded");
  });

  it("should keep the global react-aria-Checkbox class on facet options so the checkbox styles apply", () => {
    renderPage();
    const label = screen.getByRole("checkbox", { name: "Funder 1, 10 plans" }).closest("label");
    expect(label).toHaveClass("react-aria-Checkbox");
  });

  it("should show each facet option's name and count separately, so the name can wrap and the count stays right-aligned", () => {
    renderPage();
    const option = screen.getByRole("checkbox", { name: "Funder 1, 10 plans" }).closest("label") as HTMLElement;
    expect(option.querySelector(".facetOptionLabel")).toHaveTextContent(/^Funder 1$/);
    expect(option.querySelector(".facetOptionCount")).toHaveTextContent(/^\(10\)$/);
  });

  it("should open a collapsed facet section", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "Subject, 1 option" }));
    expect(screen.getByRole("checkbox", { name: "Earth Sciences, 1 plan" })).toBeInTheDocument();
  });

  it("should filter by the checked facets and can clear them", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
    const clearFilters = screen.getByRole("button", { name: "Clear filters" });
    expect(clearFilters).toBeDisabled();
    // A secondary button, not a link-styled one
    expect(clearFilters).toHaveClass("secondary");
    expect(clearFilters).not.toHaveClass("link");

    await user.click(screen.getByRole("checkbox", { name: "Funder 2, 9 plans" }));
    expect(lastOptions()).toEqual(expect.objectContaining({ funderIds: ["https://ror.org/funder2"], offset: 0 }));

    await user.click(screen.getByRole("button", { name: "Language, 1 option" }));
    await user.click(screen.getByRole("checkbox", { name: "English, 2 plans" }));
    expect(lastOptions()).toEqual(expect.objectContaining({
      funderIds: ["https://ror.org/funder2"],
      languages: ["eng"],
    }));
    expect(screen.getByText("2 filters applied")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(lastOptions()).toEqual({ offset: 0, limit: 20, sort: "featured" });
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
  });

  it("should use the app's search icon for the Search button", () => {
    renderPage();
    const button = screen.getByRole("button", { name: "Search plans" });
    expect(within(button).getByTestId("dmpIconSvgUse")).toHaveAttribute("href", "/icons/iconset.svg#icon-search");
  });

  it("should search with the entered term and clear it", async () => {
    const user = userEvent.setup();
    renderPage();
    const clear = screen.getByRole("button", { name: "Clear search" });
    expect(clear).toBeDisabled();
    // A secondary button, not a link-styled one
    expect(clear).toHaveClass("secondary");
    expect(clear).not.toHaveClass("link");

    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(input).toHaveAccessibleDescription("Please enter only letters and numbers.");
    await user.type(input, "  ocean ");
    await user.click(screen.getByRole("button", { name: "Search plans" }));
    expect(lastOptions()).toEqual(expect.objectContaining({ query: "ocean", offset: 0 }));
    expect(screen.getByText('Showing results for "ocean"')).toBeInTheDocument();

    await user.click(clear);
    expect(lastOptions()).not.toHaveProperty("query");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });

  it("should show all plans again when the search field is emptied, without waiting for a submit", async () => {
    const user = userEvent.setup();
    renderPage();
    const input = screen.getByRole("searchbox", { name: "Search" });
    await user.type(input, "ocean");
    await user.click(screen.getByRole("button", { name: "Search plans" }));
    expect(lastOptions()).toEqual(expect.objectContaining({ query: "ocean" }));

    // Editing the term doesn't search until it's submitted
    await user.type(input, "s");
    expect(lastOptions()).toEqual(expect.objectContaining({ query: "ocean" }));

    await user.clear(input);
    expect(lastOptions()).not.toHaveProperty("query");
    expect(lastOptions()).toEqual(expect.objectContaining({ offset: 0 }));
    expect(screen.queryByText(/Showing results for/)).not.toBeInTheDocument();
  });

  it("should offer Featured, Newest, Oldest and Title sorts, starting with Featured", async () => {
    const user = userEvent.setup();
    renderPage();
    const sortButton = screen.getByRole("button", { name: /Sort by/ });
    expect(sortButton).toHaveTextContent("Featured");
    await user.click(sortButton);
    expect(screen.getAllByRole("option").map((option) => option.textContent))
      .toEqual(["Featured", "Newest", "Oldest", "Title (A–Z)"]);
  });

  it.each([
    ["Newest", "created,desc"],
    ["Oldest", "created,asc"],
    ["Title (A–Z)", "title,asc"],
  ])("should sort by %s", async (label, sort) => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: /Sort by/ }));
    await user.click(screen.getByRole("option", { name: label }));
    expect(lastOptions()).toEqual(expect.objectContaining({ sort, offset: 0 }));
  });

  it("should pages through the results and moves focus to the results heading", async () => {
    const user = userEvent.setup();
    mockQuery(results({ totalCount: 45 }));
    renderPage();
    await user.click(screen.getByRole("link", { name: "Page 2" }));
    expect(lastOptions()).toEqual(expect.objectContaining({ offset: 20 }));
    expect(screen.getByRole("heading", { level: 2, name: "Plans (45)" })).toHaveFocus();
  });

  it("should go back to the first page when the search changes", async () => {
    const user = userEvent.setup();
    mockQuery(results({ totalCount: 45 }));
    renderPage();
    await user.click(screen.getByRole("link", { name: "Page 2" }));
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "soil");
    await user.click(screen.getByRole("button", { name: "Search plans" }));
    expect(lastOptions()).toEqual(expect.objectContaining({ offset: 0, query: "soil" }));
  });

  it("should show a spinner on the first load", () => {
    mockQuery(undefined, { loading: true });
    renderPage();
    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("should keep the previous results on screen while new ones load", () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      previousData: { publicPlansSearch: results() },
      loading: true,
      error: undefined,
    });
    renderPage();
    expect(within(screen.getByRole("list", { name: "Public plans" })).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("list", { name: "Public plans" }).parentElement).toHaveAttribute("aria-busy", "true");
  });

  it("should say when there are no public plans at all", () => {
    mockQuery(results({ totalCount: 0, items: [] }));
    renderPage();
    expect(screen.getByText("There are currently no public plans.")).toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("should say when nothing matches the search, and disables Sort by since there's nothing to sort", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByRole("button", { name: /Sort by/ })).toBeEnabled();

    await user.type(screen.getByRole("searchbox", { name: "Search" }), "zzz");
    mockQuery(results({ totalCount: 0, items: [] }));
    await user.click(screen.getByRole("button", { name: "Search plans" }));
    expect(screen.getByText("No public plans match your search.")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Find a plan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sort by/ })).toBeDisabled();
  });

  it("should show an error when the plans fail to load", () => {
    const error = new Error("Network error");
    mockQuery(undefined, { error });
    renderPage();
    expect(handleApolloError).toHaveBeenCalledWith(error, "PublicPlansPage.publicPlansSearch");
    expect(screen.getByText(messages.PublicPlans.messages.errors.loadFailed)).toBeInTheDocument();
  });

  it("shouldn't show an error for an aborted request", () => {
    (handleApolloError as jest.Mock).mockReturnValueOnce({ wasRealError: false });
    mockQuery(undefined, { error: new Error("aborted") });
    renderPage();
    expect(screen.queryByText(messages.PublicPlans.messages.errors.loadFailed)).not.toBeInTheDocument();
  });

  describe("should download a plan from its title", () => {
    const originalFetch = global.fetch;
    const originalCreate = window.URL.createObjectURL;
    const originalRevoke = window.URL.revokeObjectURL;
    let clickSpy: jest.SpyInstance;
    let savedFileName: string | undefined;

    beforeEach(() => {
      window.URL.createObjectURL = jest.fn(() => "blob:plan-pdf");
      window.URL.revokeObjectURL = jest.fn();
      savedFileName = undefined;
      clickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        savedFileName = this.download;
      });
    });

    afterEach(() => {
      global.fetch = originalFetch;
      window.URL.createObjectURL = originalCreate;
      window.URL.revokeObjectURL = originalRevoke;
      clickSpy.mockRestore();
    });

    it("should download the PDF the same way the landing page does", async () => {
      const user = userEvent.setup();
      global.fetch = jest.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["%PDF"]) }) as jest.Mock;
      renderPage();

      await user.click(screen.getByRole("button", { name: "Featured Ocean Plan" }));

      expect(global.fetch).toHaveBeenCalledWith(
        "/api/download-narrative?dmpId=10.48321%2FD1PLAN1&format=pdf&includeCoverPage=true" +
        "&includeSectionHeadings=true&includeQuestionText=true",
        { headers: { Accept: "application/pdf" } }
      );
      expect(savedFileName).toBe("Featured Ocean Plan.pdf");
      expect(window.URL.revokeObjectURL).toHaveBeenCalledWith("blob:plan-pdf");
      expect(mockToastAdd).not.toHaveBeenCalled();
    });

    it("should show an error toast when the download fails", async () => {
      const user = userEvent.setup();
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as jest.Mock;
      renderPage();

      await user.click(screen.getByRole("button", { name: "Featured Ocean Plan" }));

      expect(mockToastAdd).toHaveBeenCalledWith(
        messages.PublicPlans.messages.errors.downloadFailed,
        { type: "error" }
      );
      expect(logECS).toHaveBeenCalledWith("error", "PublicPlanCard.handleDownload", expect.any(Object));
      expect(savedFileName).toBeUndefined();
      // The title can be used again after a failed download
      expect(screen.getByRole("button", { name: "Featured Ocean Plan" })).toBeEnabled();
    });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderPage();
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

describe("toLandingPath", () => {
  it("should link to the landing page with the DOI's slash kept as a slash", () => {
    expect(toLandingPath("https://doi.org/10.48321/D1ABC")).toBe("/dmps/10.48321/D1ABC");
  });
});

describe("toLandingSlug", () => {
  it("should strip the DOI resolver from the DMP ID", () => {
    expect(toLandingSlug("https://doi.org/10.48321/D1ABC")).toBe("10.48321/D1ABC");
    expect(toLandingSlug("http://dx.doi.org/10.48321/D1ABC")).toBe("10.48321/D1ABC");
    expect(toLandingSlug("10.48321/D1ABC")).toBe("10.48321/D1ABC");
  });
});
