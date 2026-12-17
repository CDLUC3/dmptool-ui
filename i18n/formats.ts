import type { DateTimeFormatOptions, Formats } from "next-intl";

// The API sends dates in UTC. Formatting in UTC everywhere keeps the server render and the browser in agreement
export const timeZone = "UTC";

export const dateFormats = {
  // 09/24/2025 in en-US, 24/09/2025 in pt-BR (useFormatDate shows these with dashes)
  short: { year: "numeric", month: "2-digit", day: "2-digit" },
  // Sep 24, 2025 in en-US, 24 de set. de 2025 in pt-BR
  medium: { year: "numeric", month: "short", day: "numeric" },
  // September 24, 2025 in en-US, 24 de setembro de 2025 in pt-BR
  long: { year: "numeric", month: "long", day: "numeric" },
  // Sep 24
  monthDay: { month: "short", day: "numeric" },
  // Sep 24, 2025, 5:10 PM in en-US, 24 de set. de 2025, 17:10 in pt-BR
  dateTime: { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" },
} satisfies Record<string, DateTimeFormatOptions>;

export type DateFormat = keyof typeof dateFormats;

export const formats = { dateTime: dateFormats } satisfies Formats;
