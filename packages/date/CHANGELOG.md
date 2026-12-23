# @fiscozen/date

## 0.2.0

### Minor Changes

- 2b0a5d0: New package `@fiscozen/date`: everything about a date in one place.
  - `FzDate` shows a date as `22 dic 2025`, in Italian. `format="numeric"` writes `22/12/2025`.
  - `formatDate(value, format?)` gives the same text to the components that take a string, such as
    `FzDisplayField`.
  - `FzDatepicker` moves here from `@fiscozen/datepicker`, with its props, events and slots unchanged.
    `@fiscozen/datepicker` is deprecated: it stays on npm at its last version, without new features or
    fixes. To migrate, replace the package in the import.

  Both `FzDate` and `formatDate` take a `Date` or an ISO 8601 string, and show an instant on its Italian
  day wherever the browser is. The string is `YYYY-MM-DD`, optionally followed by
  `THH:mm[:ss[.fraction]]` and then by `Z` or `±HH:MM`. Any other string, such as `02/12/2026`, gives no
  text and a console warning.
