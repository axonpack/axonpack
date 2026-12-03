---
"@axonpack/expo-devtools": minor
---

- **Zustand tab**, from a new support, `@axonpack/expo-devtools/support/zustand/v5`: pass `ZustandSupport.configure()` in `supports` and wrap a store with `withDevtools(initializer, { name })`, or show one you can't wrap with `attachStore(store, { name })`. It shows each store's state, every change with a diff, and lets you set a value, search, pause and clear
- `name` is required and a later store with the same name replaces the earlier one. `redact` changes what the tab sees. It adds the `zustand` topic, `zustand` in the `>` prompt (`stores`, `state`, `set`) and `useSupport()`. No package to install
