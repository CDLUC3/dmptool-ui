import React from "react";
import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import logosMessages from "@/messages/en-US/staticPages/logos.json";

import LogosPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("LogosPage", () => {
  const originalEndpoint = process.env.CDN_ENDPOINT;
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    process.env.CDN_ENDPOINT = "https://cdn.example.com";
    messages = mockServerTranslations(logosMessages);
  });

  afterAll(() => {
    process.env.CDN_ENDPOINT = originalEndpoint;
  });

  it("should render the title, intro and both orientation sections", async () => {
    await renderServerPage(LogosPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Promote the DMP Tool" })).toBeInTheDocument();
    expect(screen.getByText(/Help spread the word about the DMP Tool!/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "DMP Tool logos - landscape orientation" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "DMP Tool logos - portrait orientation" })).toBeInTheDocument();
  });

  it("should show a labelled preview from the CDN for each of the 12 logos", async () => {
    await renderServerPage(LogosPage, messages);

    const previews = screen.getAllByRole("img");
    expect(previews).toHaveLength(12);
    expect(screen.getByRole("img", { name: "DMP Tool logo blue, landscape, without tagline" }))
      .toHaveAttribute("src", "https://cdn.example.com/assets/logos/landscape/DMP_Tool.png");
    expect(screen.getByText("white, portrait, with tagline")).toBeInTheDocument();
  });

  it("should link to the SVG, PNG and PDF files, with the logo name for screen readers", async () => {
    await renderServerPage(LogosPage, messages);

    const landscape = screen.getByRole("region", { name: "DMP Tool logos - landscape orientation" });
    expect(within(landscape).getByRole("link", { name: /^SVG ?, blue, landscape, with tagline$/ }))
      .toHaveAttribute("href", "https://cdn.example.com/assets/logos/landscape/DMP_Tool_strapline.svg");
    expect(within(landscape).getByRole("link", { name: /^PNG ?, blue, landscape, with tagline$/ }))
      .toHaveAttribute("href", "https://cdn.example.com/assets/logos/landscape/DMP_Tool_stapline.png");

    const portrait = screen.getByRole("region", { name: "DMP Tool logos - portrait orientation" });
    expect(within(portrait).getByRole("link", { name: /^PDF ?, white, portrait, with tagline$/ }))
      .toHaveAttribute("href", "https://cdn.example.com/assets/logos/portrait/DMP_Tool_White_Strapline.pdf");
    expect(within(landscape).getAllByRole("link")).toHaveLength(18);
    expect(within(portrait).getAllByRole("link")).toHaveLength(18);
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Promote the DMP Tool | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "LogosPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(LogosPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
