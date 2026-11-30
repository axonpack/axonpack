---
"@axonpack/expo-devtools": minor
---

- **Overrides in in-app browsers**: a block or a response override now also answers a page's `fetch` and `XMLHttpRequest` in a WebView set up with `useDevtoolsWebView`, without reaching the network. A rule you add or change reaches a page that is already open
- **Query parameter order no longer matters**: an override for `?a=1&b=2` also answers `?b=2&a=1`. A missing, extra or different parameter still doesn't match
- **`network.persist`**: keeps your overrides, blocks and network conditions across app launches in a storage adapter you pass, such as `asyncStorageAdapter`. Off by default, and each kept rule is marked Persisted in the Overrides list
