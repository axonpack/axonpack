---
"@axonpack/expo-devtools": minor
---

- **Zustand tab**, from a new support, `@axonpack/expo-devtools/support/zustand/v5`. Pass `ZustandSupport.configure()` in `supports`. Wrap a store with `withDevtools(initializer, { name })`, or show one you can't wrap with `attachStore(store, { name })`. The tab shows each store's state and every change with a diff. You can set a value, search, pause and clear, on the device and in a Zustand panel in React Native DevTools
- `name` is required, and a later store with the same name replaces the earlier one. `redact` changes what the tab sees. The support adds the `zustand` topic, `zustand` in the `>` prompt (`stores`, `state`, `set`) and `useSupport()`. You install no extra package
- With two or more stores, a store dropdown in the tab and the panel shows one store's state and changes, the first by default. **All stores**, last and marked with a warning, shows them all at once
