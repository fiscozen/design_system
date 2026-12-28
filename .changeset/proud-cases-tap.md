---
"@fiscozen/date": patch
"@fiscozen/datepicker": patch
---

`FzDatepicker` saves a date typed from the keyboard as it is typed. Before, typing `10/01/2026` saved
the first day of the current month, and after a click in the field the keys wrote nothing.

- The field shows the text as typed, and the date is saved only once it is written in full in the
  input format: as soon as it is complete or, with `autoApply: false`, on Enter or Tab. A partial
  date (`1`, `10/01`) or an impossible one (`31/02/2026`) is never saved; leaving the field with one
  puts the saved value back.
- Focus stays in the field when the calendar opens. ArrowDown moves it to the selected day, where
  the arrow keys move between days as before; Escape closes the calendar.

Props, events and slots are unchanged. `@fiscozen/datepicker` is still deprecated: this fix is
released there too because the apps still use it.
