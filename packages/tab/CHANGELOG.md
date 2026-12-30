# @fiscozen/tab

## 3.0.14

### Patch Changes

- Updated dependencies [ac7bdfd]
  - @fiscozen/action@3.0.2
  - @fiscozen/composables@1.2.1

## 3.0.13

### Patch Changes

- Updated dependencies [4fa961d]
- Updated dependencies [4fa961d]
  - @fiscozen/composables@1.2.0

## 3.0.12

### Patch Changes

- Updated dependencies [65d8e36]
  - @fiscozen/composables@1.1.6

## 3.0.11

### Patch Changes

- Updated dependencies [fbf556a]
  - @fiscozen/composables@1.1.5

## 3.0.10

### Patch Changes

- Updated dependencies [f11859d]
  - @fiscozen/style@0.5.0
  - @fiscozen/composables@1.1.4

## 3.0.9

### Patch Changes

- Updated dependencies [9a55c03]
  - @fiscozen/composables@1.1.3

## 3.0.8

### Patch Changes

- Updated dependencies [00173e9]
- Updated dependencies [763fa7e]
  - @fiscozen/composables@1.1.2

## 3.0.7

### Patch Changes

- Updated dependencies [404ccde]
- Updated dependencies [ea5c15c]
  - @fiscozen/icons@1.0.7
  - @fiscozen/composables@1.1.1

## 3.0.6

### Patch Changes

- Updated dependencies [1c2baef]
- Updated dependencies [1c2baef]
  - @fiscozen/composables@1.1.0
  - @fiscozen/style@0.4.0

## 3.0.5

### Patch Changes

- Updated dependencies [a243ebb]
  - @fiscozen/composables@1.0.4

## 3.0.4

### Patch Changes

- Updated dependencies [351b6b7]
  - @fiscozen/badge@3.0.1

## 3.0.3

### Patch Changes

- a9c33b8: Replace fragile reference-identity slot filtering and provide/inject keys with namespaced primitive strings.

  Two related Vite dev-mode regressions are fixed at the same time, both rooted in module-instance duplication that occurs when consuming apps exclude `@fiscozen/*` packages from `optimizeDeps` (needed to preserve nested npm resolution for version-conflicting transitives). When the same `.vue` or `.ts` file is loaded as multiple distinct module instances, reference-identity comparisons (`vnode.type === Component` for slot filtering, `Symbol(...)` for provide/inject keys) silently fail.

  **Slot filtering** — child components now expose a `__fzKind` marker via `defineOptions({ __fzKind: "@fiscozen/<package>/<Component>" })`, and parents filter by reading that string instead of comparing references. Affected:
  - `FzTabs` filtering `FzTab` children
  - `FzSimpleTable` filtering `FzColumn` children
  - `FzTable` filtering `FzColumn`/`FzRow` children
  - `FzButtonGroup` validating `FzButton` children
  - `FzTooltip` auto-detecting `FzButton`/`FzIconButton`/`FzLink` for interactive-element handling

  **Provide/inject keys** — the two module-scoped `Symbol(...)` injection keys are now namespaced primitive strings, applying the same value-equality property to provide/inject. Affected:
  - `@fiscozen/checkbox` `CHECKED_SET_KEY`
  - `@fiscozen/collapse` `ACCORDION_KEY`

  No public API changes; consumers do not need to update their templates or call sites.
  - @fiscozen/action@3.0.1

## 3.0.2

### Patch Changes

- Updated dependencies [34a7934]
  - @fiscozen/composables@1.0.3

## 3.0.1

### Patch Changes

- 51aba38: Fix FzTab componenent identification

## 3.0.0

### Patch Changes

- Updated dependencies
  - @fiscozen/icons@1.0.0
  - @fiscozen/action@3.0.0
  - @fiscozen/badge@3.0.0

## 2.0.0

### Patch Changes

- Updated dependencies [a26bc2c]
- Updated dependencies [a26bc2c]
- Updated dependencies [2d4fc5e]
  - @fiscozen/style@0.3.0
  - @fiscozen/icons@0.2.0
  - @fiscozen/composables@1.0.2
  - @fiscozen/action@2.0.0
  - @fiscozen/badge@2.0.0

## 1.0.0

### Major Changes

- 98d491d: Updated FzTabs to reflect new design system specs

  ### BREAKING CHANGES

  `FzTabs` doesn't automatically handle tab overflow; it is now controlled by the user via the `tabStyle` prop. Now is developer responsibility to handle the overflow of the tabs based on his use cases.

  ### NEW FEATURES
  - New `tabStyle="fullWidth"` variant: the tab container stretches to fill the full available width and each tab expands equally with centered text
  - The `tone` prop (`'neutral' | 'alert'`) is now set on individual `FzTab` components instead of the `FzTabs` container, allowing specific tabs to be highlighted independently
  - New `environment` prop (`'backoffice' | 'frontoffice'`) for sizing, replacing the deprecated `size` prop
  - New `tabStyle` prop (`'scroll' | 'picker' | 'fullWidth'`) to control tab style and overflow behavior
  - The `change` event now also emits the selected button DOM element as a second argument: `(title: string, element: HTMLElement | null)`

  ### DEPRECATED FEATURES
  - The `size` prop is deprecated: use `environment` instead
  - The `horizontalOverflow` prop is deprecated: use `tabStyle` instead

  ### DOCUMENTATION
  - Updated `FzTabs.mdx` documentation to reflect the new specifications

## 0.1.12

### Patch Changes

- 1a2df8c: Move @fiscozen/icons from dependencies to peerDependencies. Consumers now need to install @fiscozen/icons explicitly. This decouples icon updates from component version bumps.
- Updated dependencies [1a2df8c]
  - @fiscozen/badge@1.0.1

## 0.1.11

### Patch Changes

#### Modifiche dalla versione 0.1.8

- Layout **full width** del picker su dispositivi mobile
- Nuovo layout con correzioni di stile e refactoring del componente
- Gestione dell'overflow con resize automatico e `v-if` corretto
- Correzione del border radius per i tab (LIB-487)
- Rimozione dell'emit inutilizzato (LIB-478)
- Cambio automatico a un tab esistente dopo la cancellazione (LIB-478)
- Nuovi slot `tabs-end` e `tabs-content-ends` (LIB-477)
- Correzione del rendering dei figli dei tab (LIB-462)
- Hotfix per il rendering con `v-for` (LIB-460)
- Gap corretto e layout verticale con emissione dell'evento `onChange` (LIB-388)
- Updated dependencies
  - @fiscozen/badge@1.0.0
  - @fiscozen/style@0.2.0
  - @fiscozen/composables@1.0.1
