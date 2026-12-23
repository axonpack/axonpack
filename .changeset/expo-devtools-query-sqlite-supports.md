---
"@axonpack/expo-devtools": minor
---

- Query: the tab now comes from a support, `@axonpack/expo-devtools/support/tanstack-query/v5`. Pass `TanstackQuerySupport.configure({ client })` in `supports`. It exports `useSupport()` and the `QueryClientLike` and `NamedQueryClient` types.
- SQLite: the tab and its React Native DevTools panel now come from a support, `@axonpack/expo-devtools/support/sqlite/v3`, for `expo-sqlite` and `react-native-nitro-sqlite`. Pass `SQLiteSupport.configure({ databases, client, allowClear })` in `supports`. It exports `useSupport()` and the database types.
- The `query` and `sqlite` config keys and the main entry's Query and SQLite types still work but are deprecated, and the next major removes them. A key adds its support for you, and a support of the same kind in `supports` wins.
- Both tabs now sit with the other supports' tabs, before Crashes. The SQLite tab shows as soon as its support is in `supports`.
- Files: **Open in SQLite tab** needs the SQLite support with a `client`.
