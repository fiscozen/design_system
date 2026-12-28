---
'@fiscozen/alert': patch
---

`FzAlert`: the icon button on the right now has an accessible name. On a dismissible alert the close button is labelled `closeAriaLabel` (default `'Chiudi avviso'`); on an accordion the toggle is labelled `collapseAriaLabel` while open (default `'Comprimi avviso'`) and `expandAriaLabel` while closed (default `'Espandi avviso'`). Before, both rendered an empty `aria-label` and FzAlert offered no way to set one. Existing usages need no change.
