---
"@fiscozen/select": minor
---

`FzSelect` opens its options panel at most 382px tall by default, and never taller than the space between the opener and the viewport edge, instead of growing with the window. The half-visible last row shows that the list scrolls, and the first `optionsToShow` block of 25 options always overflows the panel, so the options past the first 25 load from the scroll at any window size or zoom: on a tall window they used to fit the panel, which then had no scrollbar, never emitted a scroll event, and left them unreachable, even from the keyboard. `floatingPanelMaxHeight` replaces the default. Lists of about 11 to 25 options that used to fit the panel now scroll.

Where the list still fits its panel (a small `optionsToShow`, or a `floatingPanelMaxHeight` taller than the rendered options), the select loads further blocks until the list can scroll or every option is rendered: whenever the panel is positioned (open, resize, zoom, repositioning) and when the options change.

From the keyboard, `ArrowDown` and `Tab` on the last rendered option load the next block instead of wrapping to the first option, and `End` goes to the last option of the whole list. `ArrowUp` and `Shift+Tab` on the first option wrap to the last option only when every option is rendered, and otherwise stay, instead of jumping to the last rendered option. Likewise `ArrowUp` from the filter input, with no selection, goes to the last option only when every option is rendered, and otherwise to the first one. The scroll threshold that loads the next block early is five rendered rows, measured, instead of five rows of a fixed 20px.
