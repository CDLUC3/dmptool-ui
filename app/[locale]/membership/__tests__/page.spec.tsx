import React from "react";
import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import membershipMessages from "@/messages/en-US/staticPages/membership.json";

import MembershipPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("MembershipPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(membershipMessages);
  });

  it("should render the title and paragraphs", async () => {
    await renderServerPage(MembershipPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Join Us" })).toBeInTheDocument();
    expect(screen.getByText(/The DMP Tool is free to use for both individual users/)).toBeInTheDocument();
    expect(screen.getByText(/DMP Tool participants include academic institutions/)).toBeInTheDocument();
  });

  it("should render the participation list with the nested helpdesk items", async () => {
    await renderServerPage(MembershipPage, messages);

    const notifyItem = screen.getByText(/by notifying the DMP Tool Helpdesk when:/).closest("li") as HTMLElement;
    expect(within(notifyItem).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Contribute to the maintenance and enhancement of the DMP Tool codebase")).toBeInTheDocument();
  });

  it("should link the sign up call to action to the contact page", async () => {
    await renderServerPage(MembershipPage, messages);

    expect(screen.getByRole("link", { name: "Sign up as a participating organization." }))
      .toHaveAttribute("href", "/contact");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Join Us | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "MembershipPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(MembershipPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
