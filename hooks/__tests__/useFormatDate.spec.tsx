import React from "react";
import { renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { formats, timeZone } from "@/i18n/formats";
import { useFormatDate, useFormatRelativeDate } from "@/hooks/useFormatDate";

const NOW = new Date("2026-06-14T12:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

// The same locale, time zone and formats the app gets from i18n/request.ts
const renderInLocale = <T,>(locale: string, hook: () => T): T => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <NextIntlClientProvider locale={locale} timeZone={timeZone} formats={formats} now={NOW}>
      {children}
    </NextIntlClientProvider>
  );
  return renderHook(hook, { wrapper }).result.current;
};

const formatDateIn = (locale: string) => renderInLocale(locale, useFormatDate);
const formatRelativeDateIn = (locale: string) => renderInLocale(locale, useFormatRelativeDate);

describe("useFormatRelativeDate", () => {
  it("shows how long ago a date was in the locale's language", () => {
    const twoDaysAgo = String(NOW.getTime() - 2 * DAY_MS);
    expect(formatRelativeDateIn("en-US")(twoDaysAgo)).toBe("2 days ago");
    expect(formatRelativeDateIn("pt-BR")(twoDaysAgo)).toBe("há 2 dias");
  });

  it("picks the unit unless one is given", () => {
    const formatRelativeDate = formatRelativeDateIn("en-US");
    expect(formatRelativeDate(NOW.getTime() - 5 * 60 * 1000)).toBe("5 minutes ago");
    expect(formatRelativeDate(NOW.getTime() - 20 * DAY_MS)).toBe("3 weeks ago");
    expect(formatRelativeDate(NOW.getTime() - 20 * DAY_MS, { unit: "day" })).toBe("20 days ago");
  });

  it("measures from the given time instead of now", () => {
    const formatRelativeDate = formatRelativeDateIn("en-US");
    expect(formatRelativeDate("2026-06-01", { now: Date.parse("2026-06-02") })).toBe("1 day ago");
  });

  it("returns an empty string for a missing or invalid date", () => {
    const formatRelativeDate = formatRelativeDateIn("en-US");
    expect(formatRelativeDate(null)).toBe("");
    expect(formatRelativeDate("not a date")).toBe("");
  });
});

describe("useFormatDate", () => {
  it("shows short dates with dashes in the locale's day and month order", () => {
    expect(formatDateIn("en-US")("2026-12-01")).toBe("12-01-2026");
    expect(formatDateIn("pt-BR")("2026-12-01")).toBe("01-12-2026");
  });

  it("shows month names in the locale's language and order", () => {
    expect(formatDateIn("en-US")("2026-09-01", "medium")).toBe("Sep 1, 2026");
    expect(formatDateIn("pt-BR")("2026-09-01", "medium")).toBe("1 de set. de 2026");
    expect(formatDateIn("en-US")("2026-09-01", "long")).toBe("September 1, 2026");
    expect(formatDateIn("en-US")("2026-09-01", "monthDay")).toBe("Sep 1");
  });

  it("uses the locale's clock for dates with a time", () => {
    expect(formatDateIn("en-US")("2026-11-05 18:25:21", "dateTime")).toBe("Nov 5, 2026, 6:25 PM UTC");
    expect(formatDateIn("pt-BR")("2026-11-05 18:25:21", "dateTime")).toBe("5 de nov. de 2026, 18:25 UTC");
  });

  it("reads the timestamps the API sends", () => {
    const formatDate = formatDateIn("en-US");
    expect(formatDate("1793903121000", "dateTime")).toBe("Nov 5, 2026, 6:25 PM UTC");
    expect(formatDate(1793903121000)).toBe("11-05-2026");
    // 11:30 PM UTC is still June 1st, whatever the browser's time zone
    expect(formatDate("2025-06-01 23:30:00")).toBe("06-01-2025");
  });

  it("returns an empty string for a missing or invalid date", () => {
    const formatDate = formatDateIn("en-US");
    expect(formatDate(null)).toBe("");
    expect(formatDate(undefined)).toBe("");
    expect(formatDate("")).toBe("");
    expect(formatDate("not a date")).toBe("");
  });
});
