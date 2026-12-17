import { getCalendarDateValue, parseApiDate } from '@/utils/dateUtils';

describe('parseApiDate', () => {
  it('reads milliseconds sent as a string or a number', () => {
    expect(parseApiDate('1793903121000')?.toISOString()).toBe('2026-11-05T18:25:21.000Z');
    expect(parseApiDate(1793903121000)?.toISOString()).toBe('2026-11-05T18:25:21.000Z');
  });

  it('reads a date-only value as that date in UTC', () => {
    expect(parseApiDate('2025-06-01')?.toISOString()).toBe('2025-06-01T00:00:00.000Z');
  });

  it('reads a date and time with no time zone as UTC', () => {
    expect(parseApiDate('2025-06-01 23:30:00')?.toISOString()).toBe('2025-06-01T23:30:00.000Z');
    expect(parseApiDate('2026-11-05T18:25')?.toISOString()).toBe('2026-11-05T18:25:00.000Z');
  });

  it('keeps the time zone of a timestamp that has one', () => {
    expect(parseApiDate('2026-11-05T18:25:21-08:00')?.toISOString()).toBe('2026-11-06T02:25:21.000Z');
    expect(parseApiDate('2026-11-05T18:25:21Z')?.toISOString()).toBe('2026-11-05T18:25:21.000Z');
  });

  it('returns null for missing or invalid values', () => {
    expect(parseApiDate(null)).toBeNull();
    expect(parseApiDate(undefined)).toBeNull();
    expect(parseApiDate('')).toBeNull();
    expect(parseApiDate('   ')).toBeNull();
    expect(parseApiDate('not a date')).toBeNull();
    expect(parseApiDate('9'.repeat(30))).toBeNull();
  });
});

describe('getCalendarDateValue', () => {
  it('parses a date string and passes other values through', () => {
    expect(getCalendarDateValue('2025-06-01')?.toString()).toBe('2025-06-01');
    expect(getCalendarDateValue(null)).toBeNull();
  });
});
