import React from "react";
import { render, screen, within } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";

import AccountSidebarNav, { AccountSidebarNavPagesEnum } from "..";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));

const pages = [
  { path: "profile", label: "updateProfile", page: AccountSidebarNavPagesEnum.PROFILE },
  {
    path: "update-password",
    label: "updatePassword",
    page: AccountSidebarNavPagesEnum.UPDATE_PASSWORD,
  },
  {
    path: "connections",
    label: "updateConnections",
    page: AccountSidebarNavPagesEnum.CONNECTIONS,
  },
  {
    path: "notifications",
    label: "updateNotifications",
    page: AccountSidebarNavPagesEnum.NOTIFICATIONS,
  },
  {
    path: "dev-tools",
    label: "updateDevTools",
    page: AccountSidebarNavPagesEnum.DEV_TOOLS,
  },
];

describe("AccountSidebarNav", () => {
  it("renders the related links heading and all account links by default", () => {
    render(<AccountSidebarNav />);

    expect(screen.getByRole("heading", { name: "relatedLinks", level: 2 })).toBeInTheDocument();

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(pages.length);
    pages.forEach(({ path, label }) => {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        `/account/${path}`
      );
    });
  });

  it.each(pages)("excludes the current $path page from the links", ({ label, page }) => {
    render(<AccountSidebarNav currentPage={page} />);

    const linksList = screen.getByRole("list");
    expect(within(linksList).queryByRole("link", { name: label })).not.toBeInTheDocument();
    expect(within(linksList).getAllByRole("link")).toHaveLength(pages.length - 1);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<AccountSidebarNav />);

    expect(await axe(container)).toHaveNoViolations();
  });
});