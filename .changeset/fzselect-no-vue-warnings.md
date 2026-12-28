---
"@fiscozen/action": patch
"@fiscozen/composables": patch
"@fiscozen/select": patch
---

Opening an `FzSelect` no longer fills the console of an app that compiles the design system sources (Vite dev
server, Vitest) with Vue warnings.

- `@fiscozen/action`: a text `FzAction` no longer warns `Missing required prop` for `iconName`, `iconVariant` and
  `to`. Those props stay required, at type level, exactly where they were: `iconName` and `iconVariant` with
  `variant="onlyIcon"`, `to` with `type="link"`.
- `@fiscozen/composables`: `FzFloating` no longer warns `toRefs() expects a reactive object but received a plain
  one` when it mounts.
- `@fiscozen/select`: ships both fixes; every option of an open `FzSelect` used to raise the three `FzAction`
  warnings, and its floating panel the `toRefs()` one.
