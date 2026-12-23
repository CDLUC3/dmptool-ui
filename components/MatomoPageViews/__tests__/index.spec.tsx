import { act, render } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import MatomoPageViews from "../index";

expect.extend(toHaveNoViolations);

let mockPathname = "/login";

jest.mock("@/i18n/routing", () => ({
  usePathname: () => mockPathname,
}));

const goTo = (pathname: string, search = "") => {
  mockPathname = pathname;
  window.history.pushState({}, "", `/en-US${pathname}${search}`);
};

describe("MatomoPageViews", () => {
  beforeEach(() => {
    goTo("/login");
    window._paq = [];
  });

  afterEach(() => {
    delete window._paq;
  });

  it("should not track the first page, which public/matomo.js already does", () => {
    render(<MatomoPageViews />);

    expect(window._paq).toEqual([]);
  });

  it("should track a page view without the query string when the path changes", () => {
    const { rerender } = render(<MatomoPageViews />);

    goTo("/login/reset-password", "?token=secret");
    rerender(<MatomoPageViews />);

    expect(window._paq).toEqual([
      ["setReferrerUrl", "http://localhost/en-US/login"],
      ["setCustomUrl", "http://localhost/en-US/login/reset-password"],
      ["setDocumentTitle", "/en-US/login/reset-password"],
      ["trackPageView"],
    ]);
  });

  it("should not track again when the path stays the same", () => {
    const { rerender } = render(<MatomoPageViews />);

    rerender(<MatomoPageViews />);

    expect(window._paq).toEqual([]);
  });

  it("should do nothing when Matomo isn't loaded", () => {
    delete window._paq;
    const { rerender } = render(<MatomoPageViews />);

    goTo("/projects");
    rerender(<MatomoPageViews />);

    expect(window._paq).toBeUndefined();
  });

  it("should pass axe accessibility test", async () => {
    const { container } = render(<MatomoPageViews />);
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
