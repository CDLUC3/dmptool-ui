import React from "react";
import { act, cleanup, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { serverFetchAccessToken } from "@/utils/server/serverAuthHelper";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import homeMessages from "@/messages/en-US/staticPages/home.json";

import Home, { generateMetadata } from "../page";
import { mockBlogPosts } from "../homeMockData";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/utils/server/serverAuthHelper", () => ({
  serverFetchAccessToken: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

describe("Home page", () => {
  const originalEndpoint = process.env.CDN_ENDPOINT;
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    (serverFetchAccessToken as jest.Mock).mockResolvedValue(undefined);
    process.env.CDN_ENDPOINT = "https://cdn.example.com";
    messages = mockServerTranslations(homeMessages);
  });

  afterAll(() => {
    process.env.CDN_ENDPOINT = originalEndpoint;
  });

  it("should render the hero as the only level 1 heading, inside the main landmark", async () => {
    await renderServerPage(Home, messages);

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "mainContent");
    expect(within(main).getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Best practice made easier" })).toBeInTheDocument();
    expect(screen.getByText(/With a free, community-supported service/)).toBeInTheDocument();
  });

  it("should use level 2 headings for the sections, in order", async () => {
    await renderServerPage(Home, messages);

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "How does the DMP Tool work?",
      "Getting started with the DMP Tool",
      "What are the benefits?",
      "Interested in joining as a participating organization?",
      "Learn more about the DMP Tool",
      "News and updates",
    ]);
  });

  it("should send both Get Started links to the login page", async () => {
    await renderServerPage(Home, messages);

    const links = screen.getAllByRole("link", { name: "Get Started" });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute("href", "/login"));
  });

  it("should send both Get Started links to the projects page for a signed-in user", async () => {
    (serverFetchAccessToken as jest.Mock).mockResolvedValue({ id: 1 });

    await renderServerPage(Home, messages);

    const links = screen.getAllByRole("link", { name: "Get Started" });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute("href", "/projects"));
  });

  it("should only tuck the hero under the CDL subheader for a signed-in user", async () => {
    await renderServerPage(Home, messages);
    expect(screen.getByRole("heading", { level: 1 }).closest("section")).not.toHaveClass("underSubheader");

    cleanup();
    (serverFetchAccessToken as jest.Mock).mockResolvedValue({ id: 1 });
    await renderServerPage(Home, messages);
    expect(screen.getByRole("heading", { level: 1 }).closest("section")).toHaveClass("hero", "underSubheader");
  });

  it("should list how the DMP Tool works, with decorative icons from the CDN", async () => {
    const { container } = await renderServerPage(Home, messages);

    const section = screen.getByRole("heading", { level: 2, name: "How does the DMP Tool work?" }).closest("section")!;
    const items = within(section).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(Object.values(homeMessages.HomePage.howItWorks.items));

    const icons = section.querySelectorAll("img");
    expect(icons).toHaveLength(6);
    icons.forEach((icon, index) => {
      expect(icon).toHaveAttribute("src", `https://cdn.example.com/assets/icon-${index + 1}.svg`);
      expect(icon).toHaveAttribute("alt", "");
    });
    expect(container.querySelector("img[fetchpriority='high']")).toHaveAttribute(
      "src",
      "https://cdn.example.com/assets/default2.webp"
    );
  });

  it("should show the benefits for funders, researchers and institutions", async () => {
    await renderServerPage(Home, messages);

    expect(screen.getAllByRole("heading", { level: 3 }).slice(0, 3).map((h) => h.textContent)).toEqual([
      "Funders",
      "Researchers",
      "Institutions",
    ]);
    expect(screen.getByText("Provide guidance at scale")).toBeInTheDocument();
    expect(screen.getByText("Get credit and extend the reach of your research")).toBeInTheDocument();
  });

  it("should link Join as a Partner to the membership page", async () => {
    await renderServerPage(Home, messages);

    expect(screen.getByRole("link", { name: "Join as a Partner" })).toHaveAttribute("href", "/membership");
  });

  it("should show the site stats", async () => {
    await renderServerPage(Home, messages);

    expect(screen.getByText("160,310")).toBeInTheDocument();
    expect(screen.getByText("433")).toBeInTheDocument();
    expect(screen.getByText("155,675")).toBeInTheDocument();
  });

  it("should show the latest blog posts", async () => {
    await renderServerPage(Home, messages);

    const section = screen.getByRole("heading", { level: 2, name: "News and updates" }).closest("section")!;
    expect(within(section).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
      mockBlogPosts.map((post) => post.title)
    );
    expect(section.querySelector("img")).toHaveAttribute("src", "https://cdn.example.com/assets/news-img.webp");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Best practice made easier | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "HomePage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(Home, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
