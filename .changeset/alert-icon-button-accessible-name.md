---
'@fiscozen/alert': minor
---

`FzAlert`: the icon button on the right now has an accessible name. On a dismissible alert the close button is labelled `closeAriaLabel` (default `'Chiudi avviso'`); on an accordion the toggle is labelled `collapseAriaLabel` while open (default `'Comprimi avviso'`) and `expandAriaLabel` while closed (default `'Espandi avviso'`). A dismissible accordion keeps the toggle labels, because its button shows the chevron; a click on it also emits `fzAlert:dismiss`, so an app that removes the alert on dismiss passes a close wording in `expandAriaLabel` and `collapseAriaLabel`. Before, both buttons rendered an empty `aria-label` and FzAlert offered no way to set one. Existing usages need no change.
