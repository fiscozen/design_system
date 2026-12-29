---
"@fiscozen/select": patch
---

`FzSelect` no longer logs the `disableEmitOnFocus` and `emptySearchNoFilter` deprecation warnings when it mounts
without those props. The warning still appears when a consumer passes either prop, `false` included. Both props stay
deprecated and have no effect.
