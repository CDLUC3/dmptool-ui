import React from "react";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import faqMessages from "@/messages/en-US/staticPages/faq.json";

import FaqPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("FaqPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(faqMessages);
  });

  it("should render the three groups with every question as a collapsed button", async () => {
    await renderServerPage(FaqPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "FAQ" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "About the DMP Tool",
      "For Researchers",
      "For Administrators",
    ]);

    const questions = screen.getAllByRole("button");
    expect(questions).toHaveLength(23);
    questions.forEach((question) => expect(question).toHaveAttribute("aria-expanded", "false"));
    expect(within(screen.getByRole("region", { name: "For Administrators" })).getAllByRole("button")).toHaveLength(4);
  });

  it("should link to each category from the table of contents", async () => {
    await renderServerPage(FaqPage, messages);

    const toc = screen.getByRole("navigation", { name: "On this page" });
    const links = within(toc).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["About the DMP Tool", "#faq-about"],
      ["For Researchers", "#faq-researchers"],
      ["For Administrators", "#faq-administrators"],
    ]);
    links.forEach((link) => {
      const target = document.getElementById(link.getAttribute("href")!.slice(1));
      expect(target).toHaveTextContent(link.textContent!);
    });
  });

  it("should keep other answers open when another question is expanded", async () => {
    const user = userEvent.setup();
    await renderServerPage(FaqPage, messages);

    const cost = screen.getByRole("button", { name: "How much does it cost to use the DMP Tool?" });
    const whoCanUse = screen.getByRole("button", { name: "Who can use the DMP Tool?" });

    await user.click(cost);
    await user.click(whoCanUse);

    expect(cost).toHaveAttribute("aria-expanded", "true");
    expect(whoCanUse).toHaveAttribute("aria-expanded", "true");
  });

  it("should expand and collapse an answer with the keyboard", async () => {
    const user = userEvent.setup();
    await renderServerPage(FaqPage, messages);

    const question = screen.getByRole("button", { name: "How much does it cost to use the DMP Tool?" });
    const answer = screen.getByText("The DMP Tool is FREE. Anyone can create data management plans using the DMP Tool.");
    expect(answer).not.toBeVisible();

    act(() => question.focus());
    await user.keyboard("{Enter}");
    expect(question).toHaveAttribute("aria-expanded", "true");
    expect(answer).toBeVisible();

    await user.keyboard(" ");
    expect(question).toHaveAttribute("aria-expanded", "false");
  });

  it("should render ordered lists, nested lists and links in answers", async () => {
    await renderServerPage(FaqPage, messages);

    const customizing = screen.getByRole("button", {
      name: "Where can I find help customizing the DMP Tool for my institution/organization?",
    }).closest(".question") as HTMLElement;
    expect(within(customizing).getByText("Enabling Shibboleth").closest("ul")?.parentElement?.closest("ol"))
      .toBeInTheDocument();

    expect(screen.getAllByRole("link", { name: "Funder Requirements page", hidden: true })[0])
      .toHaveAttribute("href", "/funder-requirements");
    expect(screen.getByRole("link", { name: "Quick Start Guide", hidden: true })).toHaveAttribute("href", "/quick-start-guide");
    expect(screen.getByRole("link", { name: /NIH issued new requirements/, hidden: true }))
      .toHaveAttribute("href", "https://grants.nih.gov/grants/guide/notice-files/NOT-OD-21-013.html");
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute("href", "/contact");
  });

  it("should link the participating institutions and general guidance mentions", async () => {
    await renderServerPage(FaqPage, messages);

    const publicOrgsLinks = screen.getAllByRole("link", { name: /^participat/, hidden: true })
      .filter((link) => link.getAttribute("href") === "/public-orgs");
    expect(publicOrgsLinks).toHaveLength(5);
    expect(screen.getByRole("link", { name: "Data Management General Guidance", hidden: true }))
      .toHaveAttribute("href", "/general-guidance");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("FAQ | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "FaqPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(FaqPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
