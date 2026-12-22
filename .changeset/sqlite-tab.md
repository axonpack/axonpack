---
"@axonpack/expo-devtools": minor
---

- **SQLite tab**: register your `expo-sqlite` or `react-native-nitro-sqlite` database in `config.sqlite.databases` and the panel lists its tables and columns
- **Page through rows**, 50 at a time, with the table's row count
- **Run a query**: type SQL and see the rows, or the error SQLite gave back, without anything throwing
- **Tap a row** to see every value in full, with JSON drawn as a tree, and copy or share the row as JSON
- **Redaction**: values named by `storage.redactKeys` show as `[redacted]`, by column name or by a key-value row's `key`
- **Export** the open table as CSV or JSON through the share sheet
- **Clear a table**, only after you set `sqlite.allowClear: true`, and always behind a confirm
- **SQLite's own tables** (`sqlite_sequence` and the like) are hidden until you turn them on
- **In React Native DevTools** too: the Axonpack tab has the same SQLite panel, sharing the open database, table, page and query with the device
