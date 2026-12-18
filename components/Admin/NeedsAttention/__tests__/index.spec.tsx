import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { useFormatter, useTranslations } from "next-intl";
import NeedsAttention from "../index";
import { AttentionItem } from "../attentionItems";

expect.extend(toHaveNoViolations);

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

jest.mock("next-intl", () => ({
  useFormatter: jest.fn(),
  useTranslations: jest.fn(),
}));

const feedbackRequest: AttentionItem = {
  key: "feedback-70",
  kind: "feedbackRequest",
  title: "Kelp plan",
  titleHref: "/projects/20/dmp/30",
  reviewHref: "/projects/20/dmp/30/feedback",
  from: "Priya Raman",
  date: 1785236348000,
};

const templateUpdate: AttentionItem = {
  key: "customization-50",
  kind: "templateUpdate",
  title: "NSF-GEN: Generic",
  titleHref: "/template/customizations/50",
  reviewHref: "/template/customizations/50",
  from: "National Science Foundation",
  date: 1785000000000,
};

const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("NeedsAttention", () => {
  beforeEach(() => {
    (useFormatter as jest.Mock).mockReturnValue({
      dateTime: jest.fn((date: Date) => `date-${date.getTime()}`),
    });
    (useTranslations as jest.Mock).mockImplementation((namespace: string) =>
      (key: string, values?: Record<string, unknown>) =>
        values ? `${namespace}.${key} ${JSON.stringify(values)}` : `${namespace}.${key}`
    );
  });

  it("lists each item with its type above its title, who it is from, date and a Review link", () => {
    render(<NeedsAttention items={[feedbackRequest, templateUpdate]} />);

    expect(screen.getByRole("heading", { level: 2, name: "Admin.needsAttention.heading" })).toBeInTheDocument();
    expect(screen.getByText("Admin.needsAttention.intro")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Admin.needsAttention.tableLabel" })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Admin.needsAttention.columns.title",
      "Admin.needsAttention.columns.from",
      "Admin.needsAttention.columns.date",
      "Admin.needsAttention.columns.action",
    ]);

    const [first, second] = bodyRows();
    const titleCell = within(first).getAllByRole("cell")[0];
    expect(titleCell).toHaveTextContent(/^Admin\.needsAttention\.types\.feedbackRequestKelp plan$/);
    expect(within(first).getByRole("link", { name: "Kelp plan" })).toHaveAttribute("href", "/projects/20/dmp/30");
    expect(within(first).getByText("Priya Raman")).toBeInTheDocument();
    expect(within(first).getByText("date-1785236348000")).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: /^Admin\.needsAttention\.review ?: Kelp plan$/ }))
      .toHaveAttribute("href", "/projects/20/dmp/30/feedback");

    expect(within(second).getByRole("link", { name: "NSF-GEN: Generic" }))
      .toHaveAttribute("href", "/template/customizations/50");
    expect(within(second).getByText("Admin.needsAttention.types.templateUpdate")).toBeInTheDocument();
    expect(within(second).getByText("National Science Foundation")).toBeInTheDocument();

    expect(screen.getByText('Admin.needsAttention.showing {"count":2}')).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin.needsAttention.allNotifications" }))
      .toHaveAttribute("href", "/admin/notifications");
  });

  it("says how many items there are in all when only some are shown", () => {
    render(<NeedsAttention items={[feedbackRequest, templateUpdate]} totalCount={11} />);

    expect(screen.getByText('Admin.needsAttention.showingOf {"count":2,"total":11}')).toBeInTheDocument();
    expect(screen.queryByText(/Admin\.needsAttention\.showing /)).not.toBeInTheDocument();
  });

  it("shows the title without links, and no date, when they are missing", () => {
    render(<NeedsAttention items={[{ ...feedbackRequest, titleHref: null, reviewHref: null, date: 0 }]} />);

    const [row] = bodyRows();
    expect(within(row).getByText("Kelp plan")).toBeInTheDocument();
    expect(within(row).queryByRole("link")).not.toBeInTheDocument();
    expect(within(row).queryByText(/date-/)).not.toBeInTheDocument();
  });

  it("leaves the hidden title out of Review when the item has no title", () => {
    render(<NeedsAttention items={[{ ...feedbackRequest, title: "" }]} />);
    expect(within(bodyRows()[0]).getByRole("link", { name: "Admin.needsAttention.review" })).toBeInTheDocument();
  });

  it("says when nothing needs attention, and still links to all notifications", () => {
    render(<NeedsAttention items={[]} />);

    expect(screen.getByText("Admin.needsAttention.empty")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText(/Admin\.needsAttention\.showing/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin.needsAttention.allNotifications" })).toBeInTheDocument();
  });

  it("shows a loading message while the items load", () => {
    render(<NeedsAttention items={[feedbackRequest]} isLoading />);

    expect(screen.getByText("Global.messaging.loading")).toBeInTheDocument();
    expect(screen.queryByText(/Admin\.needsAttention\.showing/)).not.toBeInTheDocument();
    expect(screen.queryByText("Admin.needsAttention.empty")).not.toBeInTheDocument();
  });

  it("should pass axe accessibility test", async () => {
    const { container } = render(<NeedsAttention items={[feedbackRequest, templateUpdate]} />);
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
