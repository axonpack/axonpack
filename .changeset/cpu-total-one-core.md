---
"@axonpack/expo-devtools": patch
---

- The CPU plot's Total line is a share of one core, like the JavaScript and UI thread lines, so it never reads below them. It can pass 100% when the app keeps more than one core busy, and the axis grows to fit
