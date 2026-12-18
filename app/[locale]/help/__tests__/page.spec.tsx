import React from "react";
import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import helpMessages from "@/messages/en-US/staticPages/help.json";

import HelpPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

describe("HelpPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(helpMessages);
  });

  it("should render the title, intro and the three help cards", async () => {
    await renderServerPage(HelpPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Help" })).toBeInTheDocument();
    expect(screen.getByText(/The DMP Tool is a free, open-source, application/)).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Help resources" });
    expect(within(section).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Help for Researchers",
      "Help for DMP Tool Administrators",
      "Data management guidance",
    ]);
  });

  it("should link each card, with the administrator help opening in a new tab", async () => {
    await renderServerPage(HelpPage, messages);

    expect(screen.getByRole("link", { name: /^Help for Researchers / })).toHaveAttribute("href", "/quick-start-guide");
    expect(screen.getByRole("link", { name: /^Data management guidance / }))
      .toHaveAttribute("href", "/general-guidance");

    const adminLink = screen.getByRole("link", { name: /^Help for DMP Tool Administrators / });
    expect(adminLink).toHaveAttribute("href", "https://github.com/CDLUC3/dmptool/wiki/Help-for-Administrators");
    expect(adminLink).toHaveAttribute("target", "_blank");
  });

  it("should describe each card", async () => {
    await renderServerPage(HelpPage, messages);

    expect(screen.getByRole("link", { name: /^Help for Researchers / })).toHaveAccessibleDescription(
      /^Get started with the DMP Tool: who can use it/
    );
    expect(screen.getByRole("link", { name: /^Help for DMP Tool Administrators / })).toHaveAccessibleDescription(
      /^Guidance for administrators on managing templates/
    );
    expect(screen.getByRole("link", { name: /^Data management guidance / })).toHaveAccessibleDescription(
      /^Best practices for planning, organizing, documenting/
    );
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Help | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "HelpPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(HelpPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
