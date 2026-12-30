# @fiscozen/action

## 3.0.2

### Patch Changes

- ac7bdfd: Opening an `FzSelect` no longer fills the console of an app that compiles the design system sources (Vite dev
  server, Vitest) with Vue warnings.
  - `@fiscozen/action`: a text `FzAction` no longer warns `Missing required prop` for `iconName`, `iconVariant` and
    `to`. Those props stay required, at type level, exactly where they were: `iconName` and `iconVariant` with
    `variant="onlyIcon"`, `to` with `type="link"`.
  - `@fiscozen/composables`: `FzFloating` no longer warns `toRefs() expects a reactive object but received a plain
one` when it mounts.
  - `@fiscozen/select`: ships both fixes; every option of an open `FzSelect` used to raise the three `FzAction`
    warnings, and its floating panel the `toRefs()` one.

## 3.0.1

### Patch Changes

- Updated dependencies [a9c33b8]
  - @fiscozen/link@1.0.1

## 3.0.0

### Patch Changes

- Updated dependencies
  - @fiscozen/icons@1.0.0

## 2.0.0

### Patch Changes

- Updated dependencies [a26bc2c]
- Updated dependencies [2d4fc5e]
  - @fiscozen/icons@0.2.0

## 1.1.1

### Patch Changes

- 1a2df8c: Move @fiscozen/icons from dependencies to peerDependencies. Consumers now need to install @fiscozen/icons explicitly. This decouples icon updates from component version bumps.

## 1.1.0

### Minor Changes

- **LIB-1902/LIB-1909: Nuovo componente FzAction.** Componente per azioni con supporto accessibilità, gestione stato disabled, e integrazione con FzActionList.

### Funzionalità principali

- Componente **FzAction** per pulsanti azione con stili e comportamenti standardizzati (LIB-1902)
- Integrazione con **FzActionList** per liste di azioni strutturate (LIB-1909)
- Gestione avanzata del **tabindex** con possibilità di override via prop (LIB-1909)
- Prop `isInteractive` come computed property per gestione stato attivo/disattivo (LIB-1909)
- Gestione dello stato **disabled** per le opzioni delle azioni (LIB-1918)
- Miglioramenti di accessibilità conformi alle linee guida ARIA (LIB-1909)

### Patch Changes

- Updated dependencies
  - @fiscozen/link@1.0.0
