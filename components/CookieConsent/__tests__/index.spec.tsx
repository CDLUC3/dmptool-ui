import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import enMessages from "@/messages/en-US/global.json";
import ptMessages from "@/messages/pt-BR/global.json";
import CookieConsent from "../index";

expect.extend(toHaveNoViolations);

// Use the real next-intl and the real Klaro, to check the text that users see
jest.mock("next-intl", () => jest.requireActual("next-intl"));
const { NextIntlClientProvider } = jest.requireActual<typeof import("next-intl")>("next-intl");

const en = enMessages.CookieConsent;
const pt = ptMessages.CookieConsent;

const withLocale = (locale: "en-US" | "pt-BR") => (
  <NextIntlClientProvider locale={locale} messages={locale === "pt-BR" ? ptMessages : enMessages}>
    <CookieConsent />
  </NextIntlClientProvider>
);

// Klaro keeps its state for as long as the module is loaded, so these tests run in order and the last one closes the banner
describe("CookieConsent", () => {
  it("should show the banner in English, labelled by its title", async () => {
    render(withLocale("en-US"));

    expect(await screen.findByRole("dialog", { name: en.title })).toBeInTheDocument();
    expect(screen.getByText(en.intro)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.accept })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy Statement" }))
      .toHaveAttribute("href", "https://cdlib.org/about/policies-and-guidelines/privacy-statement/");
  });

  it("should switch the open banner to Portuguese when the language changes", async () => {
    const { rerender } = render(withLocale("en-US"));
    await screen.findByRole("dialog", { name: en.title });

    rerender(withLocale("pt-BR"));

    expect(await screen.findByRole("dialog", { name: pt.title })).toBeInTheDocument();
    expect(screen.getByText(pt.intro)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: pt.decline })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Declaração de Privacidade" })).toBeInTheDocument();
    expect(screen.queryByText(en.intro)).not.toBeInTheDocument();
  });

  it("should add one inactive Matomo script, outside the elements React manages", async () => {
    const { container, rerender } = render(withLocale("en-US"));
    await screen.findByRole("dialog", { name: en.title });
    rerender(withLocale("pt-BR"));
    await screen.findByRole("dialog", { name: pt.title });

    const scripts = document.querySelectorAll<HTMLScriptElement>('script[data-name="matomo-tracking"]');
    expect(scripts).toHaveLength(1);
    expect(scripts[0].type).toBe("text/plain");
    expect(scripts[0]).not.toHaveAttribute("src");
    expect(container).toBeEmptyDOMElement();
  });

  it("should pass axe accessibility test", async () => {
    render(withLocale("en-US"));
    const banner = await screen.findByRole("dialog", { name: en.title });
    await act(async () => {
      expect(await axe(banner)).toHaveNoViolations();
    });
  });

  it("should delete Matomo cookies on decline, and stay closed after a language change", async () => {
    document.cookie = "_pk_id.20.ab=1; path=/";
    const { rerender } = render(withLocale("en-US"));

    await userEvent.click(await screen.findByRole("button", { name: en.decline }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(document.cookie).not.toContain("_pk_id");
    expect(decodeURIComponent(document.cookie)).toContain('"matomo-tracking":false');

    rerender(withLocale("pt-BR"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
