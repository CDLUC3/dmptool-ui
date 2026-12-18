import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import homeMessages from "@/messages/en-US/staticPages/home.json";

import HomeStats, { SiteStats } from "../index";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

const stats: SiteStats = { users: 160310, institutions: 433, plans: 155675 };

const renderStats = (locale = "en-US") =>
  render(
    <NextIntlClientProvider locale={locale} timeZone="UTC" messages={homeMessages}>
      <HomeStats stats={stats} />
    </NextIntlClientProvider>
  );

describe("HomeStats", () => {
  it("should render the heading and description", () => {
    renderStats();

    expect(screen.getByRole("heading", { level: 2, name: "Learn more about the DMP Tool" })).toBeInTheDocument();
    expect(screen.getByText(/Explore the DMP Tool's features/)).toBeInTheDocument();
  });

  it("should list each count with its label", () => {
    renderStats();

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "160,310Users",
      "433Participating Institutions",
      "155,675Plans",
    ]);
  });

  it("should format the counts for the locale", () => {
    renderStats("pt-BR");

    expect(screen.getByText("160.310")).toBeInTheDocument();
    expect(screen.getByText("155.675")).toBeInTheDocument();
  });

  it("should link participating institutions to the public organizations page", () => {
    renderStats();

    expect(screen.getByRole("link", { name: "Participating Institutions" })).toHaveAttribute("href", "/public-orgs");
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderStats();

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
