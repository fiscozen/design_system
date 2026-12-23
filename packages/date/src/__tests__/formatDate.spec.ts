import { describe, it, expect, vi } from 'vitest'
import { formatDate } from '..'

describe('formatDate', () => {
  it.each([
    ['2025-01-05', '5 gen 2025'],
    ['2025-02-28', '28 feb 2025'],
    ['2025-03-01', '1 mar 2025'],
    ['2025-04-30', '30 apr 2025'],
    ['2025-05-16', '16 mag 2025'],
    ['2025-06-30', '30 giu 2025'],
    ['2025-07-10', '10 lug 2025'],
    ['2025-08-20', '20 ago 2025'],
    ['2025-09-09', '9 set 2025'],
    ['2025-10-31', '31 ott 2025'],
    ['2025-11-30', '30 nov 2025'],
    ['2025-12-22', '22 dic 2025']
  ])('writes %s as "%s" by default', (value, expected) => {
    expect(formatDate(value)).toBe(expected)
  })

  it('pads day and month to two digits in the numeric format', () => {
    expect(formatDate('2025-03-05', 'numeric')).toBe('05/03/2025')
  })

  it('accepts 29 February of a leap year', () => {
    expect(formatDate('2024-02-29')).toBe('29 feb 2024')
  })

  describe('Italian day of an instant', () => {
    it('moves a late UTC evening to the next Italian day', () => {
      expect(formatDate('2025-12-22T23:30:00Z')).toBe('23 dic 2025')
    })

    it('follows daylight saving time', () => {
      expect(formatDate('2025-07-10T22:00:00Z')).toBe('11 lug 2025')
    })

    it('reads the offset and the microseconds of an API timestamp', () => {
      expect(formatDate('2025-12-22T00:15:00.123456+01:00')).toBe('22 dic 2025')
    })

    it('formats a Date by its Italian day', () => {
      expect(formatDate(new Date('2025-12-31T23:30:00Z'))).toBe('1 gen 2026')
    })
  })

  it('keeps the day as written when the time has no offset', () => {
    process.env.TZ = 'America/New_York'

    expect(formatDate('2025-12-22T23:30:00')).toBe('22 dic 2025')
  })

  it.each([null, undefined, ''])('returns an empty string for %j, without a warning', (value) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(formatDate(value)).toBe('')
    expect(warn).not.toHaveBeenCalled()
  })

  it.each([
    ['an Italian numeric date', '02/12/2026'],
    ['a day that does not exist', '2025-02-30'],
    ['a month that does not exist', '2025-13-01'],
    ['an hour that does not exist', '2025-12-22T25:00:00Z'],
    ['an hour that does not exist, without an offset', '2025-12-22T25:00:00'],
    ['free text', 'domani'],
    ['an invalid Date', new Date('domani')]
  ])('returns an empty string and warns for %s', (_case, value) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(formatDate(value)).toBe('')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[formatDate]'))
  })
})
