---
"@axonpack/expo-devtools": minor
---

- **Redux is now a support**, `@axonpack/expo-devtools/support/redux/v5`. Pass `ReduxSupport.configure({ allow, deny, disabledByDefault })` in `supports` and import `devtoolsReduxEnhancer` from that entry. It adds `useSupport()`, `redux` in the `>` prompt (`state`, `actions`, `dispatch`), and a Redux panel in React Native DevTools that reads the same stores as the tab
- **Deprecated**: `devtoolsReduxEnhancer` from the main entry, the `redux` config key and `devtools.reduxStore`. They still work and the next major release removes them. If you set both the key and the support, the support wins and the start logs that once
- **Several Redux stores**: `devtoolsReduxEnhancer({ name })` keeps each store's actions and state apart. The tab and the panel get a store dropdown once there are two (the first store by default, **All stores** last with a warning since it can be slow), `redux` in the `>` prompt follows the picked store, and the `redux` topic gains a `store` column. Unnamed stores are `store`, `store 2`, and so on
- **Every tab refreshes at most about 3 times a second** (Redux, Zustand, Network, Console, Navigation, AI usage, Performance), so a busy app no longer re-renders them on every change. Every change is still recorded. While paused they stop refreshing
