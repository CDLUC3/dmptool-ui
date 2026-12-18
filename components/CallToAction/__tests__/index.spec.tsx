import React from "react";
import { act, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";

import CallToAction, { CallToActionProps } from "../index";

expect.extend(toHaveNoViolations);

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

const renderCallToAction = (props: Partial<CallToActionProps> = {}) =>
  render(
    <CallToAction
      heading="Getting started with the DMP Tool"
      description="Create data management and sharing plans."
      linkText="Get Started"
      href="/login"
      {...props}
    />
  );

describe("CallToAction", () => {
  it("should render the heading, description and link", () => {
    renderCallToAction();

    expect(screen.getByRole("heading", { level: 2, name: "Getting started with the DMP Tool" })).toBeInTheDocument();
    expect(screen.getByText("Create data management and sharing plans.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Started" })).toHaveAttribute("href", "/login");
  });

  it("should be yellow without an arrow by default", () => {
    renderCallToAction();

    const banner = screen.getByRole("heading", { level: 2 }).closest("section");
    expect(banner).toHaveClass("callToAction", "yellow");
    expect(screen.getByRole("link")).toHaveClass("link");
    expect(screen.getByRole("link")).not.toHaveClass("arrow");
  });

  it("should use the blue background, the arrow and a custom class when set", () => {
    renderCallToAction({ variant: "blue", showArrow: true, className: "spacing" });

    const banner = screen.getByRole("heading", { level: 2 }).closest("section");
    expect(banner).toHaveClass("callToAction", "blue", "spacing");
    expect(banner).not.toHaveClass("yellow");
    expect(screen.getByRole("link")).toHaveClass("link", "arrow");
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderCallToAction();

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
