import {
  DateValue,
  parseDate,
} from "@internationalized/date";


// A date and time with no time zone, like "2025-09-24 17:10:11"
const ZONELESS_DATE_TIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

// Parse a date from the API: milliseconds ("1758733811000"), a date ("2025-09-24"), a date and time with no
// time zone ("2025-09-24 17:10:11"), or any other string Date understands (e.g. ISO with a time zone).
// The API sends dates with no time zone in UTC, but `new Date()` reads a date and time with no time zone as
// local time, which shifts it by the browser's UTC offset. So read them as UTC.
export const parseApiDate = (value: string | number | null | undefined): Date | null => {
  if (value == null) return null;

  const text = String(value).trim();
  if (text === '') return null;

  let date: Date;
  if (/^\d+$/.test(text)) {
    date = new Date(Number(text));
  } else if (ZONELESS_DATE_TIME.test(text)) {
    date = new Date(`${text.replace(' ', 'T')}Z`);
  } else {
    date = new Date(text);
  }
  return Number.isNaN(date.getTime()) ? null : date;
};

// Helper function to safely get a CalendarDate value
export const getCalendarDateValue = (dateValue: DateValue | string | null) => {
  if (!dateValue) return null;
  return typeof dateValue === 'string' ? parseDate(dateValue) : dateValue;
};
