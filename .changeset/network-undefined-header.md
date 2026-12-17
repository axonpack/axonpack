---
"@axonpack/expo-devtools": patch
---

- A request with a header set to `undefined` or `null` no longer crashes the app when the Network tab shows it. Such headers are left out of the recorded request and out of Copy as cURL, Copy as fetch and the code snippets
