const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

/** The player's own calendar day, never UTC, so the day changes at local midnight. */
export function toLocalDateString(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDate(dateString: string): [year: number, month: number, day: number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) {
    throw new Error(`Not a YYYY-MM-DD date: ${dateString}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Calendar dates as UTC midnights, so summer time can never add or remove an hour. */
function toUtcMidnight(dateString: string): number {
  const [year, month, day] = parseDate(dateString);
  return Date.UTC(year, month - 1, day);
}

function fromUtcMidnight(time: number): string {
  const date = new Date(time);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Whole days from `from` to `to`; negative when `to` comes first. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / MS_PER_DAY);
}

export function addDays(dateString: string, days: number): string {
  return fromUtcMidnight(toUtcMidnight(dateString) + days * MS_PER_DAY);
}

/** ISO 8601 week, for example `2026-W50`. Weeks start on Monday; week 1 holds the first Thursday. */
export function isoWeekKey(dateString: string): string {
  const time = toUtcMidnight(dateString);
  const weekday = (new Date(time).getUTCDay() + 6) % 7;
  const thursday = time + (3 - weekday) * MS_PER_DAY;
  const year = new Date(thursday).getUTCFullYear();
  const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / MS_PER_DAY / 7) + 1;
  return `${year}-W${pad(week)}`;
}

/** `2026-12-11` becomes `11-12-2026`. */
export function formatDayMonthYear(dateString: string): string {
  const [year, month, day] = parseDate(dateString);
  return `${pad(day)}-${pad(month)}-${pad(year, 4)}`;
}
