# @fiscozen/dialog

## 0.1.44

### Patch Changes

- Updated dependencies [ac7bdfd]
  - @fiscozen/composables@1.2.1

## 0.1.43

### Patch Changes

- Updated dependencies [4fa961d]
- Updated dependencies [4fa961d]
  - @fiscozen/composables@1.2.0

## 0.1.42

### Patch Changes

- Updated dependencies [65d8e36]
  - @fiscozen/composables@1.1.6

## 0.1.41

### Patch Changes

- Updated dependencies [9e4acc2]
  - @fiscozen/button@3.2.0

## 0.1.40

### Patch Changes

- Updated dependencies [fbf556a]
  - @fiscozen/composables@1.1.5

## 0.1.39

### Patch Changes

- Updated dependencies [f11859d]
  - @fiscozen/style@0.5.0
  - @fiscozen/button@3.1.3
  - @fiscozen/composables@1.1.4

## 0.1.38

### Patch Changes

- Updated dependencies [9a55c03]
  - @fiscozen/composables@1.1.3

## 0.1.37

### Patch Changes

- Updated dependencies [00173e9]
- Updated dependencies [763fa7e]
  - @fiscozen/composables@1.1.2

## 0.1.36

### Patch Changes

- Updated dependencies [ea5c15c]
  - @fiscozen/composables@1.1.1

## 0.1.35

### Patch Changes

- Updated dependencies [1c2baef]
- Updated dependencies [1c2baef]
  - @fiscozen/composables@1.1.0
  - @fiscozen/style@0.4.0
  - @fiscozen/button@3.1.2

## 0.1.34

### Patch Changes

- @fiscozen/button@3.1.1

## 0.1.33

### Patch Changes

- Updated dependencies [d835f37]
  - @fiscozen/button@3.1.0

## 0.1.32

### Patch Changes

- 172fe72: Pad dialog content by the safe-area insets so full-screen dialogs on notched
  devices (e.g. iPhone with Dynamic Island) keep their header — title and close
  button — clear of the status bar instead of rendering underneath it, where the
  close button was untappable (HD-24264). `env(safe-area-inset-*)` resolves to
  `0px` on every non-notched surface, so there is no visual change off-device.
- Updated dependencies [a243ebb]
  - @fiscozen/composables@1.0.4

## 0.1.31

### Patch Changes

- Updated dependencies [a9c33b8]
  - @fiscozen/button@3.0.1

## 0.1.30

### Patch Changes

- Updated dependencies [34a7934]
  - @fiscozen/composables@1.0.3

## 0.1.29

### Patch Changes

- @fiscozen/button@3.0.0

## 0.1.28

### Patch Changes

- Updated dependencies [a26bc2c]
  - @fiscozen/style@0.3.0
  - @fiscozen/button@2.0.0
  - @fiscozen/composables@1.0.2

## 0.1.27

### Patch Changes

- Updated dependencies [1a2df8c]
  - @fiscozen/button@1.0.2

## 0.1.26

### Patch Changes

#### Modifiche dalla versione 0.1.24

- Aggiunta della prop `closeOnEscape` con valore predefinito per consentire la chiusura del dialog premendo Escape
- Updated dependencies
  - @fiscozen/button@1.0.1
  - @fiscozen/style@0.2.0
  - @fiscozen/composables@1.0.1
