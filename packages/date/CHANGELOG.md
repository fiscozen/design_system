# @fiscozen/date

## 0.2.1

### Patch Changes

- 5039a81: `FzDatepicker` saves a date typed from the keyboard as it is typed. Before, typing `10/01/2026` saved
  the first day of the current month, and after a click in the field the keys wrote nothing.
  - The field shows the text as typed, and the date is saved only once it is written in full in the
    input format: as soon as it is complete or, with `autoApply: false`, on Enter or Tab. A partial
    date (`1`, `10/01`) or an impossible one (`31/02/2026`) is never saved; leaving the field with one
    puts the saved value back.
  - Focus stays in the field when the calendar opens. ArrowDown moves it to the selected day, where
    the arrow keys move between days as before; Escape closes the calendar. Shift+Tab from the
    calendar goes back to the field, keeping the text typed there.

  Props, events and slots are unchanged. `@fiscozen/datepicker` is deprecated and keeps the old
  behaviour: the apps get the fix when they move to `@fiscozen/date`.

- Updated dependencies [ac7bdfd]
  - @fiscozen/composables@1.2.1
  - @fiscozen/input@3.7.1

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
