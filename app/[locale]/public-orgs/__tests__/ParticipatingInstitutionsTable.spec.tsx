import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import { useQuery } from "@apollo/client/react";
import { handleApolloError } from "@/utils/index";
import globalMessages from "@/messages/en-US/global.json";
import publicOrgsMessages from "@/messages/en-US/staticPages/publicOrgs.json";

import ParticipatingInstitutionsTable from "../ParticipatingInstitutionsTable";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

jest.mock("@apollo/client/react", () => ({
  useQuery: jest.fn(),
}));

jest.mock("@/utils/index", () => ({
  handleApolloError: jest.fn(() => ({ wasRealError: true, message: "Network error" })),
}));

const mockUseQuery = useQuery as unknown as jest.Mock;

// Unsorted, and two more than fit on one page
const institutions = [
  { uri: "https://ror.org/005781934", displayName: "Baylor University (baylor.edu)" },
  { uri: "https://ror.org/052w4zt36", displayName: "American University (american.edu)" },
  { uri: "https://dmptool.org/affiliations/83c32cc7", displayName: "University of Alabama" },
  { uri: "https://ror.org/036rp1748", displayName: "Universidade de São Paulo (usp.br)" },
  { uri: "https://ror.org/03efmqc40", displayName: "Arizona State University (asu.edu)" },
  null,
  { uri: "https://ror.org/05qwgg493", displayName: "Boston University (bu.edu)" },
  { uri: "https://ror.org/05abbep66", displayName: "Brandeis University (brandeis.edu)" },
  { uri: "https://ror.org/03yrm5c26", displayName: "California Digital Library (cdlib.org)" },
  { uri: "https://ror.org/02e3zdp86", displayName: "Boise State University (boisestate.edu)" },
  { uri: "https://ror.org/05by5hm18", displayName: "California State Polytechnic University (cpp.edu)" },
  { uri: "https://ror.org/01an7q238", displayName: "University of California, Berkeley (berkeley.edu)" },
  { uri: "https://ror.org/00f54p054", displayName: "Stanford University (stanford.edu)" },
];

const SORTED_NAMES = [
  "American University (american.edu)",
  "Arizona State University (asu.edu)",
  "Baylor University (baylor.edu)",
  "Boise State University (boisestate.edu)",
  "Boston University (bu.edu)",
  "Brandeis University (brandeis.edu)",
  "California Digital Library (cdlib.org)",
  "California State Polytechnic University (cpp.edu)",
  "Stanford University (stanford.edu)",
  "Universidade de São Paulo (usp.br)",
  "University of Alabama",
  "University of California, Berkeley (berkeley.edu)",
];

const mockQueryResult = (result: Record<string, unknown>) => {
  mockUseQuery.mockReturnValue({ data: undefined, loading: false, error: undefined, ...result });
};

const renderTable = () =>
  render(
    <NextIntlClientProvider
      locale="en-US"
      timeZone="UTC"
      messages={{ ...globalMessages, ...publicOrgsMessages }}
    >
      <ParticipatingInstitutionsTable />
    </NextIntlClientProvider>
  );

const bodyRows = () => screen.getAllByRole("row").slice(1);
const rowNames = () => bodyRows().map((row) => row.textContent?.replace(" (Opens in a new tab)", ""));
const searchBox = () => screen.getByRole("searchbox", { name: "Search institutions" });

describe("ParticipatingInstitutionsTable", () => {
  beforeEach(() => {
    mockQueryResult({ data: { participatingAffiliations: institutions } });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should show a loading message until the institutions load", () => {
    mockQueryResult({ loading: true });
    renderTable();

    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("should show the first page of institutions in alphabetical order", () => {
    renderTable();

    expect(screen.getByRole("grid", { name: "Participating Institutions" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Institution/ })).toBeInTheDocument();
    expect(rowNames()).toEqual(SORTED_NAMES.slice(0, 10));
    expect(screen.getByText("Showing 1–10 of 12 institutions")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
  });

  it("should link institutions to their ROR record and show the others as plain text", async () => {
    renderTable();

    const link = screen.getByRole("link", { name: /American University/ });
    expect(link).toHaveAttribute("href", "https://ror.org/052w4zt36");
    expect(link).toHaveAttribute("target", "_blank");

    await userEvent.click(screen.getByRole("link", { name: "Page 2" }));

    const alabamaRow = bodyRows().find((row) => row.textContent === "University of Alabama");
    expect(alabamaRow).toBeDefined();
    expect(within(alabamaRow!).queryByRole("link")).not.toBeInTheDocument();
  });

  it("should page through the institutions", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(rowNames()).toEqual(SORTED_NAMES.slice(10));
    expect(screen.getByText("Showing 11–12 of 12 institutions")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("should sort Z to A and back when the column header is pressed", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("columnheader", { name: /Institution/ }));
    expect(rowNames()).toEqual([...SORTED_NAMES].reverse().slice(0, 10));

    await userEvent.click(screen.getByRole("columnheader", { name: /Institution/ }));
    expect(rowNames()).toEqual(SORTED_NAMES.slice(0, 10));
  });

  it("should go back to the first page when the sort changes", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("link", { name: "Page 2" }));
    await userEvent.click(screen.getByRole("columnheader", { name: /Institution/ }));

    expect(screen.getByText("Showing 1–10 of 12 institutions")).toBeInTheDocument();
  });

  it("should filter by name or domain, ignoring case and accents", async () => {
    renderTable();

    await userEvent.type(searchBox(), "CALIFORNIA");
    expect(rowNames()).toEqual([
      "California Digital Library (cdlib.org)",
      "California State Polytechnic University (cpp.edu)",
      "University of California, Berkeley (berkeley.edu)",
    ]);
    expect(screen.getByText("Showing 1–3 of 3 institutions")).toBeInTheDocument();

    await userEvent.clear(searchBox());
    await userEvent.type(searchBox(), "sao paulo");
    expect(rowNames()).toEqual(["Universidade de São Paulo (usp.br)"]);
    expect(screen.getByText("Showing 1–1 of 1 institution")).toBeInTheDocument();

    await userEvent.clear(searchBox());
    await userEvent.type(searchBox(), "bu.edu");
    expect(rowNames()).toEqual(["Boston University (bu.edu)"]);
  });

  it("should go back to the first page when the search changes", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("link", { name: "Page 2" }));
    // Every institution except California Digital Library has a "u"
    await userEvent.type(searchBox(), "u");

    expect(screen.getByText("Showing 1–10 of 11 institutions")).toBeInTheDocument();
  });

  it("should say when nothing matches and clear the search", async () => {
    renderTable();

    await userEvent.type(searchBox(), "nowhere");

    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(screen.getByText("No institutions match your search.")).toBeInTheDocument();
    expect(screen.getByText("Showing 0 institutions")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(searchBox()).toHaveValue("");
    expect(searchBox()).toHaveFocus();
    expect(rowNames()).toEqual(SORTED_NAMES.slice(0, 10));
  });

  it("should show every institution on one page and switch back to pages", async () => {
    renderTable();

    await userEvent.click(screen.getByRole("button", { name: "View all" }));

    expect(rowNames()).toEqual(SORTED_NAMES);
    expect(screen.getByText("Showing 1–12 of 12 institutions")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "View by page" }));

    expect(rowNames()).toEqual(SORTED_NAMES.slice(0, 10));
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("should hide the paging controls when everything fits on one page", async () => {
    renderTable();

    await userEvent.type(searchBox(), "boston");

    expect(screen.queryByRole("button", { name: "View all" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });

  it("should say when there are no participating institutions", () => {
    mockQueryResult({ data: { participatingAffiliations: [] } });
    renderTable();

    expect(screen.getByText("There are no participating institutions to show yet.")).toBeInTheDocument();
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });

  it("should show an error when the institutions fail to load", () => {
    const error = new Error("Network error");
    mockQueryResult({ error });
    renderTable();

    expect(handleApolloError).toHaveBeenCalledWith(error, "ParticipatingInstitutionsTable.participatingAffiliations");
    expect(
      screen.getByText("We couldn't load the participating institutions. Please try again later.")
    ).toBeInTheDocument();
  });

  it("should ignore aborted requests", () => {
    (handleApolloError as jest.Mock).mockReturnValueOnce({ wasRealError: false, message: "" });
    mockQueryResult({ error: new Error("aborted"), data: { participatingAffiliations: institutions } });
    renderTable();

    expect(screen.queryByText(/couldn't load/)).not.toBeInTheDocument();
    expect(rowNames()).toEqual(SORTED_NAMES.slice(0, 10));
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderTable();

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
