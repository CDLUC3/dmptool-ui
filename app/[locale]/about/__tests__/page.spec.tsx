import React from "react";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import aboutMessages from "@/messages/en-US/staticPages/about.json";

import AboutPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("AboutPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(aboutMessages);
  });

  it("should render the title and every section heading", async () => {
    await renderServerPage(AboutPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "What is the DMP Tool?",
      "DMP Tool Background",
      "Machine-actionable Data Management Plans",
      "How to Participate in the DMP Tool",
    ]);
  });

  it("should render the paragraphs and nested participation list", async () => {
    await renderServerPage(AboutPage, messages);

    expect(screen.getByText(/The original DMP Tool was a grassroots effort/)).toBeInTheDocument();
    expect(screen.getByText(/The DMP Tool is a free, open-source, application/)).toBeInTheDocument();
    expect(screen.getByText("Funders release new requirements that are not reflected in the tool")).toBeInTheDocument();
  });

  it("should link to internal pages and external sites", async () => {
    await renderServerPage(AboutPage, messages);

    expect(screen.getByRole("link", { name: "Editorial Board" })).toHaveAttribute("href", "/editorial-board");
    expect(screen.getByRole("link", { name: "DMP Tool participants" })).toHaveAttribute("href", "/public-orgs");
    expect(screen.getByRole("link", { name: "contact us" })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/signup");
    const sloan = screen.getByRole("link", { name: /Alfred P. Sloan Foundation/ });
    expect(sloan).toHaveAttribute("href", "https://sloan.org/");
    expect(sloan).toHaveAttribute("target", "_blank");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("About | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "AboutPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(AboutPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
