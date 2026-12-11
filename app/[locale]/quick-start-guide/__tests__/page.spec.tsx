import React from "react";
import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import quickStartGuideMessages from "@/messages/en-US/staticPages/quickStartGuide.json";

import QuickStartGuidePage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("QuickStartGuidePage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(quickStartGuideMessages);
  });

  it("should render the title and the four sections in order", async () => {
    await renderServerPage(QuickStartGuidePage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Quick start guide for reseachers" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Contents",
      "Who can use the tool?",
      "Overview of My Dashboard",
      "How do I create a data management plan?",
      "How do I get help from someone at my institution?",
    ]);
  });

  it("should link the contents to the section anchors used by the old page", async () => {
    await renderServerPage(QuickStartGuidePage, messages);

    const contents = screen.getByRole("navigation", { name: "Contents" });
    const links = within(contents).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "#who-can-use-the-tool",
      "#overview-of-my-dashboard",
      "#how-do-i-create-a-data-management-plan",
      "#how-do-i-get-help-from-someone-at-my-institution",
    ]);
    links.forEach((link) => {
      expect(document.getElementById(link.getAttribute("href")!.slice(1))).toBeInTheDocument();
    });
  });

  it("should link to the membership, public plans and funder requirements pages", async () => {
    await renderServerPage(QuickStartGuidePage, messages);

    expect(screen.getByRole("link", { name: "participating institutions" })).toHaveAttribute("href", "/membership");
    expect(screen.getAllByRole("link", { name: "public plans" })[0]).toHaveAttribute("href", "/public-plans");
    expect(screen.getByRole("link", { name: "funder requirements" })).toHaveAttribute("href", "/funder-requirements");
  });

  it("should show the screenshots with alt text and fixed sizes", async () => {
    await renderServerPage(QuickStartGuidePage, messages);

    const dashboard = screen.getByRole("img", { name: "Screenshot of the My Dashboard page" });
    expect(dashboard).toHaveAttribute("width", "1432");
    expect(dashboard).toHaveAttribute("height", "1108");
    expect(screen.getByRole("img", { name: "Screenshot of the Create plan page" })).toHaveAttribute("width", "1426");
  });

  it("should list the Finalize tab twice, as the old page does", async () => {
    await renderServerPage(QuickStartGuidePage, messages);

    expect(screen.getAllByText("Finalize:")).toHaveLength(2);
    expect(screen.getAllByText("identified your funder")).toHaveLength(2);
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Quick start guide for reseachers | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "QuickStartGuidePage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(QuickStartGuidePage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
