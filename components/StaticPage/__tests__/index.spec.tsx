import React from "react";
import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { mockScrollTo } from "@/__mocks__/common";

import StaticPage from "../index";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => ({
  useTranslations: jest.fn(() => (key: string) => key),
}));

describe("StaticPage", () => {
  beforeEach(() => {
    mockScrollTo();
  });

  it("should render the title, breadcrumbs and content", () => {
    render(
      <StaticPage title="About">
        <p>Page content</p>
      </StaticPage>
    );

    expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "breadcrumbs.home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Page content")).toBeInTheDocument();
  });

  it("should set the document title", () => {
    render(<StaticPage title="About"><p>Page content</p></StaticPage>);

    expect(document.title).toBe("About | DMP Tool");
  });

  it("should add a custom class to the content container", () => {
    render(<StaticPage title="About" className="custom"><p>Page content</p></StaticPage>);

    expect(screen.getByText("Page content").parentElement).toHaveClass("custom");
  });

  it("should limit the content to a readable width by default", () => {
    render(<StaticPage title="About"><p>Page content</p></StaticPage>);

    expect(screen.getByText("Page content").parentElement).toHaveClass("content", "readable");
  });

  it("should drop the readable width limit when fullWidth is set", () => {
    render(<StaticPage title="Editorial Board" fullWidth><p>Page content</p></StaticPage>);

    const content = screen.getByText("Page content").parentElement;
    expect(content).toHaveClass("content");
    expect(content).not.toHaveClass("readable");
  });

  it("should pass axe accessibility test", async () => {
    const { container } = render(<StaticPage title="About"><p>Page content</p></StaticPage>);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
