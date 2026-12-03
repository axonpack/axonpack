---
"@axonpack/expo-devtools": minor
---

- **Redux is now a support**, `@axonpack/expo-devtools/support/redux/v5`. Pass `ReduxSupport.configure({ allow, deny, disabledByDefault })` in `supports` and import `devtoolsReduxEnhancer` from that entry. It adds `useSupport()`, `redux` in the `>` prompt (`state`, `actions`, `dispatch`), and a Redux panel in React Native DevTools that reads the same stores as the tab
- **Deprecated**: `devtoolsReduxEnhancer` from the main entry, the `redux` config key and `devtools.reduxStore`. They still work and the next major release removes them. If you set both the key and the support, the support wins and the start logs that once
