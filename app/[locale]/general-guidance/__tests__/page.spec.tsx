import { act, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { getTranslations } from "next-intl/server";
import { mockScrollTo } from "@/__mocks__/common";
import { mockServerTranslations, renderServerPage } from "@/__mocks__/staticPage";
import generalGuidanceMessages from "@/messages/en-US/staticPages/generalGuidance.json";

import GeneralGuidancePage, { generateMetadata } from "../page";
import { guidanceSections } from "../sections";

expect.extend(toHaveNoViolations);

jest.mock("next-intl/server", () => ({
  getTranslations: jest.fn(),
}));

describe("GeneralGuidancePage", () => {
  let messages: ReturnType<typeof mockServerTranslations>;

  beforeEach(() => {
    mockScrollTo();
    messages = mockServerTranslations(generalGuidanceMessages);
  });

  it("should render the title and the ten sections in order", async () => {
    await renderServerPage(GeneralGuidancePage, messages);

    expect(screen.getByRole("heading", { level: 1, name: "Data management general guidance" })).toBeInTheDocument();
    expect(screen.getAllByRole("region").map((region) => region.querySelector("h2")?.textContent)).toEqual([
      "Introduction",
      "Types of Data",
      "File Formats",
      "Organizing Files",
      "Metadata: Data Documentation",
      "Persistent Identifiers",
      "Security and Storage",
      "Sharing and Archiving",
      "Citing Data",
      "Copyright and Privacy",
    ]);
  });

  it("should link the table of contents to each section", async () => {
    await renderServerPage(GeneralGuidancePage, messages);

    const contents = screen.getByRole("navigation", { name: "Table of Contents" });
    const links = within(contents).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(guidanceSections.map((s) => `#${s.id}`));
    links.forEach((link) => {
      expect(document.getElementById(link.getAttribute("href")!.slice(1))).toHaveTextContent(link.textContent!);
    });
  });

  it("should render nested lists, bold text and line breaks", async () => {
    await renderServerPage(GeneralGuidancePage, messages);

    const network = screen.getByText("Keep confidential data off the Internet");
    expect(network.closest("ul")?.parentElement).toHaveTextContent(/^Network security/);
    expect(screen.getByText("Observational").tagName).toBe("STRONG");
    expect(screen.getByText(/Among other requirements, the plans must:/).querySelector("br")).toBeInTheDocument();
  });

  it("should open outside links in a new tab", async () => {
    await renderServerPage(GeneralGuidancePage, messages);

    const memorandum = screen.getByRole("link", { name: /^memorandum/ });
    expect(memorandum).toHaveAttribute(
      "href",
      "https://obamawhitehouse.archives.gov/blog/2013/02/22/expanding-public-access-results-federally-funded-research"
    );
    expect(memorandum).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link", { name: /^https:\/\/www\.re3data\.org\// }))
      .toHaveAttribute("href", "https://www.re3data.org/");
  });

  it("should set the page title in the metadata", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ locale: "en-US" }) });

    expect(metadata.title).toBe("Data management general guidance | DMP Tool");
    expect(getTranslations).toHaveBeenCalledWith({ locale: "en-US", namespace: "GeneralGuidancePage" });
  });

  it("should pass axe accessibility test", async () => {
    const { container } = await renderServerPage(GeneralGuidancePage, messages);

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
