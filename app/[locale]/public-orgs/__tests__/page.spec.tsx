import React from "react";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import publicOrgsMessages from "@/messages/en-US/staticPages/publicOrgs.json";

import PublicOrgsPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock("../ParticipatingInstitutionsTable", () => ({
  __esModule: true,
  default: () => <div data-testid="participating-institutions-table" />,
}));

describe("PublicOrgsPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(publicOrgsMessages);
  });

  it("should render the title and intro", async () => {
    await renderServerPage(PublicOrgsPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Participating Institutions" })).toBeInTheDocument();
    expect(screen.getByText(/can login with their own institutional accounts/)).toBeInTheDocument();
  });

  it("should link to the About page", async () => {
    await renderServerPage(PublicOrgsPage, messages);

    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  });

  it("should render the participating institutions table", async () => {
    await renderServerPage(PublicOrgsPage, messages);

    expect(screen.getByTestId("participating-institutions-table")).toBeInTheDocument();
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Participating Institutions | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "PublicOrgsPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(PublicOrgsPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
