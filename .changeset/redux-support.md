---
"@axonpack/expo-devtools": minor
---

- **Redux is now a support**, `@axonpack/expo-devtools/support/redux/v5`: pass `ReduxSupport.configure({ allow, deny })` in `supports` and import `devtoolsReduxEnhancer` from that entry. It adds `useSupport()` and `redux` in the `>` prompt (`state`, `actions`, `dispatch`)
- **Deprecated**: `devtoolsReduxEnhancer` from the main entry, the `redux` config key and `devtools.reduxStore`. They still work and go in the next major. With both the key and the support set, the support wins and the start says so once
