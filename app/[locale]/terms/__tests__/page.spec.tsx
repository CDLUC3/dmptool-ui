import React from "react";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import termsMessages from "@/messages/en-US/staticPages/terms.json";

import TermsPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("TermsPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(termsMessages);
  });

  it("should render the terms sections in order", async () => {
    await renderServerPage(TermsPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Terms of use & Privacy policy" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "DMP Tool",
      "Your personal details",
      "Privacy statement",
      "Freedom of Information",
      "Sharing and Reuse",
      "Passwords",
      "Analytics Use",
      "Third party APIs",
      "Revisions",
    ]);
  });

  it("should show the terms revision date and leave the privacy statement to its own page", async () => {
    await renderServerPage(TermsPage, messages);

    expect(screen.getByText(/last revised on December 19, 2023/)).toBeInTheDocument();
    expect(screen.queryByText(/last revised on May 21st, 2018/)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Information about you/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "DMP Tool privacy statement" })).toHaveAttribute("href", "/privacy");
  });

  it("should render bold text and links in the paragraphs", async () => {
    await renderServerPage(TermsPage, messages);

    expect(screen.getByText("Users who choose Public visibility for their plans").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: /California Digital Library \(CDL\)/ }))
      .toHaveAttribute("href", "http://www.cdlib.org/");
    expect(screen.getByRole("link", { name: /Personal data Matomo analytics collects and why/ }))
      .toHaveAttribute("href", "https://matomo.org/faq/new-to-piwik/personal-data-matomo-analytics-collects-and-why/");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Terms of use & Privacy policy | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "TermsPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(TermsPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
