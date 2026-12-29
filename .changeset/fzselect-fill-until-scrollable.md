---
"@fiscozen/select": patch
---

`FzSelect` no longer stops at the first `optionsToShow` options when they fit the panel. A list without a scrollbar never emits a scroll event, the only trigger of lazy loading, so on a tall window or at a low zoom the options past the first 25 were unreachable, even from the keyboard. The select now loads further blocks until the list can scroll or every option is rendered: whenever the panel is positioned (open, resize, zoom, repositioning) and when the options change.

From the keyboard, `ArrowDown` and `Tab` on the last rendered option load the next block instead of wrapping to the first option, and `End` goes to the last option of the whole list. `ArrowUp` and `Shift+Tab` on the first option wrap to the last option only when every option is rendered, and otherwise stay, instead of jumping to the last rendered option. Likewise `ArrowUp` from the filter input, with no selection, goes to the last option only when every option is rendered, and otherwise to the first one. The scroll threshold that loads the next block early is five rendered rows, measured, instead of five rows of a fixed 20px.
