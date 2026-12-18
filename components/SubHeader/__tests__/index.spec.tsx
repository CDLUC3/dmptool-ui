/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { useQuery } from "@apollo/client/react";
import { AffiliationSubHeaderMenuDocument, MeDocument } from "@/generated/graphql";
import { useAuthContext } from "@/context/AuthContext";
import { handleApolloError } from "@/utils/index";
import SubHeader, { SubHeaderBar } from "../index";

expect.extend(toHaveNoViolations);

jest.mock("@apollo/client/react", () => ({
  useQuery: jest.fn(),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuthContext: jest.fn(),
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, string | number>) =>
    values ? `${key} ${Object.values(values).join(" ")}` : key,
}));

jest.mock("@/utils/index", () => ({
  handleApolloError: jest.fn(() => ({ wasRealError: true })),
}));

type QueryResult = { data?: any; loading?: boolean; error?: Error };

const ORG_URI = "https://ror.org/00pjdza24";
const CDN_BASE = "http://localhost:4566/local-s3-bucket/";

const meData = { me: { affiliation: { uri: ORG_URI } } };

const affiliation = (overrides: Record<string, unknown> = {}) => ({
  affiliationByURI: {
    __typename: "Affiliation" as const,
    id: 1,
    displayName: "University of California, Davis",
    displayAbbreviation: "UCD",
    homepage: "https://www.ucdavis.edu",
    contactName: "Data help desk",
    contactEmail: "help@ucdavis.edu",
    logoName: "logos/ucdavis.png",
    logoURI: `${CDN_BASE}logos/ucdavis.png`,
    subHeaderLinks: [
      { id: 1, text: "Library", url: "https://library.ucdavis.edu" },
      { id: 2, text: "Research data services", url: "https://data.ucdavis.edu" },
    ],
    ...overrides,
  },
});

const mockQueries = ({ me = { data: meData }, menu = { data: affiliation() } }: {
  me?: QueryResult;
  menu?: QueryResult;
} = {}) => {
  (useQuery as unknown as jest.Mock).mockImplementation((document: unknown, options?: { skip?: boolean }) => {
    if (options?.skip) return { loading: false, data: undefined };
    if (document === MeDocument) return { loading: false, ...me };
    if (document === AffiliationSubHeaderMenuDocument) return { loading: false, ...menu };
    throw new Error("Unexpected query");
  });
};

describe("SubHeader", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: true });
    mockQueries();
  });

  it("renders nothing for a signed-out visitor and skips both queries", () => {
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: false });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
    expect(useQuery).toHaveBeenCalledWith(MeDocument, { skip: true });
    expect(useQuery).toHaveBeenCalledWith(AffiliationSubHeaderMenuDocument, expect.objectContaining({ skip: true }));
  });

  it("looks up the sub-header using the signed-in user's affiliation URI", () => {
    render(<SubHeader />);

    expect(useQuery).toHaveBeenCalledWith(AffiliationSubHeaderMenuDocument, {
      variables: { uri: ORG_URI },
      skip: false,
    });
  });

  it("skips the sub-header query until the user's affiliation is known", () => {
    mockQueries({ me: { loading: true, data: undefined } });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
    expect(useQuery).toHaveBeenCalledWith(AffiliationSubHeaderMenuDocument, expect.objectContaining({ skip: true }));
  });

  it("shows the saved logo linked to the organization's homepage", () => {
    render(<SubHeader />);

    const logo = screen.getByRole("img", { name: "logoAlt University of California, Davis" });
    expect(logo).toHaveAttribute("src", `${CDN_BASE}logos/ucdavis.png`);

    const homepageLink = logo.closest("a");
    expect(homepageLink).toHaveAttribute("href", "https://www.ucdavis.edu");
    expect(homepageLink).toHaveAttribute("target", "_blank");
    expect(homepageLink).toHaveTextContent("opensInNewTab");
    expect(screen.queryByText("University of California, Davis")).not.toBeInTheDocument();
  });

  it("shows the organization abbreviation instead when there is no logo, even though the API still returns a logoURI", () => {
    mockQueries({ menu: { data: affiliation({ logoName: null, logoURI: `${CDN_BASE}null` }) } });

    render(<SubHeader />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("UCD")).toHaveAttribute("title", "University of California, Davis");
  });

  it("falls back to the organization name when there is no logo and no abbreviation", () => {
    mockQueries({ menu: { data: affiliation({ logoName: null, displayAbbreviation: "  " }) } });

    render(<SubHeader />);

    expect(screen.getByText("University of California, Davis")).toBeInTheDocument();
    expect(screen.queryByText("UCD")).not.toBeInTheDocument();
  });

  it("does not link the logo when the organization has no homepage", () => {
    mockQueries({ menu: { data: affiliation({ homepage: null }) } });

    render(<SubHeader />);

    const logo = screen.getByRole("img", { name: "logoAlt University of California, Davis" });
    expect(logo.closest("a")).toBeNull();
  });

  it("shows each saved link opening in a new tab, with its full text available when it is cut off", () => {
    render(<SubHeader />);

    const nav = screen.getByRole("navigation", { name: "navLabel University of California, Davis" });
    const library = within(nav).getByRole("link", { name: /Library/ });
    expect(library).toHaveAttribute("href", "https://library.ucdavis.edu");
    expect(library).toHaveAttribute("target", "_blank");
    expect(library).toHaveAttribute("title", "Library");

    const dataServices = within(nav).getByRole("link", { name: /Research data services/ });
    expect(dataServices).toHaveAttribute("href", "https://data.ucdavis.edu");
  });

  it("falls back to the URL when a link has no text", () => {
    mockQueries({
      menu: { data: affiliation({ subHeaderLinks: [{ id: 1, text: "  ", url: "https://grants.ucdavis.edu" }] }) },
    });

    render(<SubHeader />);

    expect(screen.getByRole("link", { name: /https:\/\/grants\.ucdavis\.edu/ })).toHaveAttribute(
      "href",
      "https://grants.ucdavis.edu"
    );
  });

  it("shows every saved link as the server returns it, including non-web links", () => {
    mockQueries({
      menu: { data: affiliation({ subHeaderLinks: [{ id: 1, text: "Grants office", url: "mailto:grants@ucdavis.edu" }] }) },
    });

    render(<SubHeader />);

    expect(screen.getByRole("link", { name: /Grants office/ })).toHaveAttribute("href", "mailto:grants@ucdavis.edu");
  });

  it("shows the contact email as a mailto link that says it opens the email app", () => {
    render(<SubHeader />);

    const contact = screen.getByRole("link", { name: /Data help desk/ });
    expect(contact).toHaveAttribute("href", "mailto:help@ucdavis.edu");
    expect(contact).not.toHaveAttribute("target");
    expect(contact).toHaveAttribute("title", "help@ucdavis.edu");
    expect(contact).toHaveTextContent("emailLinkHint");
    expect(within(contact).getByTestId("dmpIconSvgUse")).toHaveAttribute("href", "/icons/iconset.svg#icon-mail");
  });

  it("styles the contact email exactly like the other links, with its icon in the same place", () => {
    render(<SubHeader />);

    const library = screen.getByRole("link", { name: /Library/ });
    const contact = screen.getByRole("link", { name: /Data help desk/ });
    expect(contact.className).toBe(library.className);
    expect(contact.firstElementChild?.className).toBe(library.firstElementChild?.className);
    expect(within(contact).getByTestId("dmpIconSvg").previousElementSibling).toBe(contact.firstElementChild);
    expect(within(library).getByTestId("dmpIconSvg").previousElementSibling).toBe(library.firstElementChild);
  });

  it("renders the bar from props without fetching, for the styleguide", () => {
    render(<SubHeaderBar organization={affiliation({ logoName: null }).affiliationByURI} />);

    expect(screen.getByText("UCD")).toBeInTheDocument();
    expect(useQuery).not.toHaveBeenCalled();
  });

  it("uses the email address as the contact link text when there is no contact name", () => {
    mockQueries({ menu: { data: affiliation({ contactName: null }) } });

    render(<SubHeader />);

    expect(screen.getByRole("link", { name: /help@ucdavis\.edu/ })).toHaveAttribute("href", "mailto:help@ucdavis.edu");
  });

  it("still shows the bar with just the organization abbreviation and contact email", () => {
    mockQueries({ menu: { data: affiliation({ logoName: null, subHeaderLinks: [] }) } });

    render(<SubHeader />);

    expect(screen.getByText("UCD")).toBeInTheDocument();
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "https://www.ucdavis.edu",
      "mailto:help@ucdavis.edu",
    ]);
  });

  it("leaves out the links list when the organization only has a logo", () => {
    mockQueries({ menu: { data: affiliation({ contactEmail: null, subHeaderLinks: null }) } });

    render(<SubHeader />);

    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("hides the bar when the organization has no logo, no links and no contact email", () => {
    mockQueries({
      menu: { data: affiliation({ logoName: null, contactEmail: "  ", subHeaderLinks: [] }) },
    });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
  });

  it("hides the bar while the organization is loading", () => {
    mockQueries({ menu: { loading: true, data: undefined } });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
  });

  it("logs a failed lookup and hides the bar", () => {
    const error = new Error("Network down");
    mockQueries({ menu: { data: undefined, error } });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
    expect(handleApolloError).toHaveBeenCalledWith(error, "SubHeader.affiliationSubHeaderMenu");
  });

  describe("showing more links", () => {
    const fiveLinks = [1, 2, 3, 4, 5].map((id) => ({ id, text: `Link ${id}`, url: `https://example.edu/${id}` }));
    const listOf = (name: RegExp) => screen.getByRole("link", { name }).closest("ul");
    const label = (toggle: HTMLElement, text: string) =>
      Array.from(toggle.querySelectorAll(".toggleLabels > span")).find((span) => span.textContent?.includes(text));

    it("shows every link on wider screens when hiding one would save no room, but still collapses them on mobile", () => {
      render(<SubHeader />);

      expect(screen.getAllByRole("list")).toHaveLength(1);
      const toggle = screen.getByRole("button", { name: /linksToggle 3/ });
      expect(toggle).toHaveClass("toggleMobileOnly");
      expect(toggle).not.toHaveTextContent("hiddenLinks");
    });

    it("keeps the contact email visible and puts the rest of the links in a separate row behind the toggle", () => {
      mockQueries({ menu: { data: affiliation({ subHeaderLinks: fiveLinks }) } });

      render(<SubHeader />);

      const primary = listOf(/Link 1/);
      const overflow = listOf(/Link 3/);
      expect(primary).toHaveClass("primaryLinks");
      expect(overflow).toHaveClass("overflowLinks");
      expect(within(primary!).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
        "https://example.edu/1",
        "https://example.edu/2",
        "mailto:help@ucdavis.edu",
      ]);
      expect(within(overflow!).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
        "https://example.edu/3",
        "https://example.edu/4",
        "https://example.edu/5",
      ]);

      const toggle = screen.getByRole("button", { name: /hiddenLinks 3/ });
      expect(toggle).not.toHaveClass("toggleMobileOnly");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle).toHaveAttribute("aria-controls", `${primary!.id} ${overflow!.id}`);
      expect(label(toggle, "linksToggle 6")).not.toHaveClass("labelInactive");
      expect(label(toggle, "hiddenLinks 3")).not.toHaveClass("labelInactive");
      expect(label(toggle, "less")).toHaveClass("labelInactive");
      expect(screen.getByRole("navigation")).toHaveClass("collapsed");
    });

    it("shows three links and hides two when there is no contact email", () => {
      mockQueries({ menu: { data: affiliation({ contactEmail: null, subHeaderLinks: fiveLinks }) } });

      render(<SubHeader />);

      expect(listOf(/Link 3/)).toHaveClass("primaryLinks");
      expect(listOf(/Link 4/)).toHaveClass("overflowLinks");
      expect(screen.getByRole("button", { name: /hiddenLinks 2/ })).toBeInTheDocument();
    });

    it("reveals the hidden links and moves focus to the first one, then collapses them again", async () => {
      // Act like a wide screen, where only the overflow row is hidden while collapsed
      const noRects: DOMRectList = document.createElement("a").getClientRects();
      const oneRect: DOMRectList = Object.create(noRects, { length: { value: 1 } });
      const rectsSpy = jest.spyOn(HTMLAnchorElement.prototype, "getClientRects").mockImplementation(function (this: HTMLAnchorElement) {
        const hidden = !!this.closest(".collapsed") && !!this.closest(".overflowLinks");
        return hidden ? noRects : oneRect;
      });
      mockQueries({ menu: { data: affiliation({ subHeaderLinks: fiveLinks }) } });
      const user = userEvent.setup();

      render(<SubHeader />);
      const toggle = screen.getByRole("button", { name: /hiddenLinks 3/ });

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(label(toggle, "less")).not.toHaveClass("labelInactive");
      expect(label(toggle, "hiddenLinks 3")).toHaveClass("labelInactive");
      expect(label(toggle, "linksToggle 6")).not.toHaveClass("labelInactive");
      expect(screen.getByRole("navigation")).toHaveClass("expanded");
      expect(screen.getByRole("link", { name: /Link 3/ })).toHaveFocus();

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByRole("navigation")).toHaveClass("collapsed");
      expect(toggle).toHaveFocus();
      rectsSpy.mockRestore();
    });

    it("moves focus to the first link when the whole list was hidden, as on mobile", async () => {
      const user = userEvent.setup();

      render(<SubHeader />);
      await user.click(screen.getByRole("button", { name: /linksToggle 3/ }));

      expect(screen.getByRole("link", { name: /Library/ })).toHaveFocus();
    });

    it("has no toggle when the bar has only one link", () => {
      mockQueries({ menu: { data: affiliation({ contactEmail: null, subHeaderLinks: fiveLinks.slice(0, 1) }) } });

      render(<SubHeader />);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.getByRole("navigation")).not.toHaveClass("mobileCollapsible");
    });
  });

  it("should pass axe accessibility test", async () => {
    mockQueries({
      menu: {
        data: affiliation({
          subHeaderLinks: [1, 2, 3, 4, 5].map((id) => ({ id, text: `Link ${id}`, url: `https://example.edu/${id}` })),
        }),
      },
    });
    const { container } = render(<SubHeader />);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
