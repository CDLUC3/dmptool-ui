import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import privacyMessages from "@/messages/en-US/staticPages/privacy.json";

import PrivacyPage, { generateMetadata } from "../page";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

describe("PrivacyPage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(privacyMessages);
  });

  it("should render the privacy statement headings in order", async () => {
    await renderServerPage(PrivacyPage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Privacy statement" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Information about you: how we use it and with whom we share it",
      "Revisions",
    ]);
  });

  it("should list the legitimate interests and keep the revision date", async () => {
    await renderServerPage(PrivacyPage, messages);

    const list = screen.getByText("For network and information security purposes.").closest("ul") as HTMLElement;
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/last revised on May 21st, 2018/)).toBeInTheDocument();
  });

  it("should link the contact email address", async () => {
    await renderServerPage(PrivacyPage, messages);

    expect(screen.getByRole("link", { name: "dmptool@ucop.edu" })).toHaveAttribute("href", "mailto:dmptool@ucop.edu");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Privacy statement | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "PrivacyPage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(PrivacyPage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
