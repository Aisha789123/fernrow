import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  formatDayMonthYear,
  isoWeekKey,
  toLocalDateString,
} from '../src/core/dates';

describe('test setup', () => {
  it('runs in the Amsterdam time zone, so summer time is really tested', () => {
    expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(-60);
    expect(new Date(2026, 6, 15).getTimezoneOffset()).toBe(-120);
  });
});

describe('toLocalDateString', () => {
  it('uses the local calendar day', () => {
    expect(toLocalDateString(new Date(2026, 11, 11, 9, 30))).toBe('2026-12-11');
  });

  it('does not use the UTC day just after midnight', () => {
    const justAfterMidnight = new Date('2026-12-10T23:30:00Z');
    expect(toLocalDateString(justAfterMidnight)).toBe('2026-12-11');
  });

  it('stays on the right day just before midnight', () => {
    expect(toLocalDateString(new Date(2026, 11, 10, 23, 59, 59))).toBe('2026-12-10');
  });

  it('handles the night summer time starts', () => {
    expect(toLocalDateString(new Date('2026-03-28T23:30:00Z'))).toBe('2026-03-29');
    expect(toLocalDateString(new Date('2026-03-29T01:30:00Z'))).toBe('2026-03-29');
    expect(toLocalDateString(new Date('2026-03-29T21:59:00Z'))).toBe('2026-03-29');
    expect(toLocalDateString(new Date('2026-03-29T22:01:00Z'))).toBe('2026-03-30');
  });

  it('handles the night winter time starts', () => {
    expect(toLocalDateString(new Date('2026-10-24T22:30:00Z'))).toBe('2026-10-25');
    expect(toLocalDateString(new Date('2026-10-25T22:59:00Z'))).toBe('2026-10-25');
    expect(toLocalDateString(new Date('2026-10-25T23:01:00Z'))).toBe('2026-10-26');
  });

  it('pads months and days', () => {
    expect(toLocalDateString(new Date(2027, 0, 5))).toBe('2027-01-05');
  });
});

describe('daysBetween', () => {
  it('counts whole days', () => {
    expect(daysBetween('2026-12-10', '2026-12-11')).toBe(1);
    expect(daysBetween('2026-12-10', '2026-12-10')).toBe(0);
    expect(daysBetween('2026-12-11', '2026-12-10')).toBe(-1);
  });

  it('is not thrown off by summer or winter time', () => {
    expect(daysBetween('2026-03-28', '2026-03-29')).toBe(1);
    expect(daysBetween('2026-03-29', '2026-03-30')).toBe(1);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });

  it('crosses the end of a month and a year', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
  });

  it('rejects text that is not a date', () => {
    expect(() => daysBetween('11-12-2026', '2026-12-11')).toThrow();
  });
});

describe('addDays', () => {
  it('moves across months, years and summer time', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
  });
});

describe('isoWeekKey', () => {
  it('gives the ISO week', () => {
    expect(isoWeekKey('2026-12-10')).toBe('2026-W50');
    expect(isoWeekKey('2026-01-01')).toBe('2026-W01');
  });

  it('starts the week on Monday', () => {
    expect(isoWeekKey('2026-12-13')).toBe('2026-W50');
    expect(isoWeekKey('2026-12-14')).toBe('2026-W51');
  });

  it('puts days around new year in the right year', () => {
    expect(isoWeekKey('2027-01-01')).toBe('2026-W53');
    expect(isoWeekKey('2024-12-30')).toBe('2025-W01');
    expect(isoWeekKey('2021-01-03')).toBe('2020-W53');
  });
});

describe('formatDayMonthYear', () => {
  it('writes the date the Dutch way', () => {
    expect(formatDayMonthYear('2026-12-11')).toBe('11-12-2026');
    expect(formatDayMonthYear('2027-01-05')).toBe('05-01-2027');
  });
});
