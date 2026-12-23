---
"@axonpack/expo-devtools": minor
---

- Network: import `@axonpack/expo-devtools/boot` first in the entry file to record requests made while the app's modules load, before the provider renders. Development builds only. The provider then applies `network.redactHeaders` and `network.redact` to those rows, or drops them when `enabled` is false.
