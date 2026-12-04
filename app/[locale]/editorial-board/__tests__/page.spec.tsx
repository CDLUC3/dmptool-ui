import React from "react";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import editorialBoardMessages from "@/messages/en-US/staticPages/editorialBoard.json";

import EditorialBoardPage, { generateMetadata } from "../page";
import { editorialBoardMembers } from "../members";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("EditorialBoardPage", () => {
  const originalEndpoint = process.env.CDN_ENDPOINT;
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    process.env.CDN_ENDPOINT = "https://cdn.example.com";
    messages = mockServerTranslations(editorialBoardMessages);
  });

  afterAll(() => {
    process.env.CDN_ENDPOINT = originalEndpoint;
  });

  it("should render the title and intro", async () => {
    await renderServerPage(EditorialBoardPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Editorial Board" })).toBeInTheDocument();
    expect(screen.getByText(/The DMP Tool Editorial Board ensures/)).toBeInTheDocument();
  });

  it("should render every member with their title", async () => {
    await renderServerPage(EditorialBoardPage, messages);

    const names = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(names).toEqual(editorialBoardMembers.map((member) => member.name));
    expect(names).toHaveLength(13);
    expect(screen.getByText("Digital Curation Librarian, Wake Forest University")).toBeInTheDocument();
    expect(screen.getByText("Research Data Librarian, STEM, Penn State University")).toBeInTheDocument();
  });

  it("should load member photos from the CDN with the member's name as alt text", async () => {
    await renderServerPage(EditorialBoardPage, messages);

    const photos = screen.getAllByRole("img");
    expect(photos).toHaveLength(13);
    expect(photos[0]).toHaveAttribute("src", "https://cdn.example.com/assets/HeatherBarnes.jpg");
    expect(photos[0]).toHaveAccessibleName("Photo of Heather L Barnes, PhD");
    expect(photos[0]).toHaveAttribute("width", "96");
    expect(photos[0]).toHaveAttribute("height", "96");
    expect(photos[2]).toHaveAttribute("src", "https://cdn.example.com/assets/Renata_Curty.JPG");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Editorial Board | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "EditorialBoardPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(EditorialBoardPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
