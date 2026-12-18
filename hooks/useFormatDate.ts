import { useCallback } from 'react';
import { useFormatter, useNow, type RelativeTimeFormatOptions } from 'next-intl';
import { DateFormat, dateFormats } from '@/i18n/formats';
import { parseApiDate } from '@/utils/dateUtils';

type ApiDate = string | number | null | undefined;

// Format a date from the API for the current locale, in one of the styles in `@/i18n/formats`.
// Short dates use dashes: 12-01-2026 in en-US, 01-12-2026 in pt-BR.
// Returns an empty string for a missing or invalid date.
export const useFormatDate = () => {
  const format = useFormatter();

  return useCallback(
    (date: ApiDate, style: DateFormat = 'short'): string => {
      const parsedDate = parseApiDate(date);
      if (!parsedDate) return '';

      const formatted = format.dateTime(parsedDate, dateFormats[style]);
      return style === 'short' ? formatted.replace(/[/.]/g, '-') : formatted;
    },
    [format]
  );
};

// Format how long ago a date from the API was for the current locale: "2 days ago" in en-US, "há 2 dias" in pt-BR.
// Picks the unit (minutes, days, weeks, ...) unless `options.unit` is given.
// Returns an empty string for a missing or invalid date.
export const useFormatRelativeDate = () => {
  const format = useFormatter();
  const now = useNow();

  return useCallback(
    (date: ApiDate, options?: RelativeTimeFormatOptions): string => {
      const parsedDate = parseApiDate(date);
      if (!parsedDate) return '';

      return format.relativeTime(parsedDate, { ...options, now: options?.now ?? now });
    },
    [format, now]
  );
};
