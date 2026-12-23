---
"@axonpack/expo-devtools": patch
---

- The CPU plot's Total line counts every thread in the app, native ones included, as a share of one core, like the JavaScript and UI thread lines. So it never reads below them. It can pass 100% when the app keeps more than one core busy, and the axis grows to fit
