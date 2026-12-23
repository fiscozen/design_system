import type { FzDateFormat, FzDateValue } from './types'

/** An ISO 8601 day, optionally followed by a time and an offset. Groups: the day, the offset. */
const ISO_DATE = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/

/*
 * The zone is pinned because these are Italian fiscal dates: with the browser's zone, a reader
 * abroad would see the day before or the day after.
 */
const FORMATTERS: Record<FzDateFormat, Intl.DateTimeFormat> = {
  medium: /* @__PURE__ */ new Intl.DateTimeFormat('it-IT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/Rome'
  }),
  numeric: /* @__PURE__ */ new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Europe/Rome'
  })
}

const INVALID_DATE = NaN

/** Whether an ISO day exists: `new Date('2025-02-30')` is 2 March in V8, not an invalid date. */
function isCalendarDay(day: string): boolean {
  const midnight = new Date(day)
  return !Number.isNaN(midnight.getTime()) && midnight.toISOString().startsWith(day)
}

/**
 * Reads an ISO string. Without an offset the day is taken as written: UTC midnight falls on the
 * same day in Italy, whatever the browser's zone.
 */
function parseIsoDate(value: string): Date {
  const match = ISO_DATE.exec(value)
  if (!match) return new Date(INVALID_DATE)

  const [, day, offset] = match
  const isRealDate = isCalendarDay(day) && !Number.isNaN(new Date(value).getTime())
  if (!isRealDate) return new Date(INVALID_DATE)

  return new Date(offset ? value : day)
}

/**
 * Writes a date in Italian, as `22 dic 2025` by default.
 *
 * Only one form of ISO 8601 is read: `YYYY-MM-DD`, optionally followed by `THH:mm[:ss[.fraction]]`
 * and then by `Z` or `±HH:MM`. `02/12/2026` is 2 December in Italy and 12 February for
 * `new Date()`, so it is refused rather than guessed.
 *
 * @param value - A `Date`, or a string in that form: `2025-12-22`, `2025-12-22T10:30:00+01:00`
 * @param format - `medium` for `22 dic 2025`, `numeric` for `22/12/2025`
 * @returns The date as text; an empty string without a value, or with one that is not a date
 */
export function formatDate(value: FzDateValue, format: FzDateFormat = 'medium'): string {
  if (!value) return ''

  const date = typeof value === 'string' ? parseIsoDate(value) : value
  if (Number.isNaN(date.getTime())) {
    console.warn(
      `[formatDate] "${value}" is not a valid Date, nor a date written as 2025-12-22 or 2025-12-22T10:30:00+01:00.`
    )
    return ''
  }

  return FORMATTERS[format].format(date)
}
