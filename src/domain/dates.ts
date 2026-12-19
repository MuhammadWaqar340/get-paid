import type { LocalDate } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalDate(d: Date): LocalDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today(): LocalDate {
  return toLocalDate(new Date());
}

/** Midnight local time of a LocalDate. */
export function parseLocalDate(s: LocalDate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: LocalDate, days: number): LocalDate {
  const d = parseLocalDate(s);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

/** Whole days from a to b (b - a). Uses UTC to ignore daylight-saving shifts. */
export function daysBetween(a: LocalDate, b: LocalDate): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function maxDate(a: LocalDate, b: LocalDate): LocalDate {
  return a >= b ? a : b;
}

/** "3 Jan", or "3 Jan 2027" when not this year. */
export function shortDate(s: LocalDate, ref: LocalDate = today(), locale?: string): string {
  const d = parseLocalDate(s);
  const sameYear = s.slice(0, 4) === ref.slice(0, 4);
  return d.toLocaleDateString(locale ?? 'en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** "Sat 3 Jan". */
export function weekdayDate(s: LocalDate, locale?: string): string {
  const d = parseLocalDate(s);
  return d.toLocaleDateString(locale ?? 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "Friday, 15 January". */
export function longDate(s: LocalDate, locale?: string): string {
  const d = parseLocalDate(s);
  return d.toLocaleDateString(locale ?? 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** "Due in 3 days", "Due today", "12 days late". */
export function relativeDue(dueDate: LocalDate, ref: LocalDate = today()): string {
  const diff = daysBetween(ref, dueDate);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff > 1) return `In ${diff} days`;
  const late = -diff;
  return late === 1 ? '1 day' : `${late} days`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function monthName(s: LocalDate, locale?: string): string {
  return parseLocalDate(s).toLocaleDateString(locale ?? 'en-GB', { month: 'long' });
}

export function monthShort(s: LocalDate, locale?: string): string {
  return parseLocalDate(s).toLocaleDateString(locale ?? 'en-GB', { month: 'short' });
}
