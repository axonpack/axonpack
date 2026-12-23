---
"@axonpack/expo-devtools": minor
---

- **Open a SQLite database by name**: set `sqlite.client` to `expo-sqlite` or `NitroSQLite` and register `{ name }`, with an optional `path` for its folder. The tab opens it the first time you pick it and keeps the connection
- **Per-database client**: an entry's own `client` wins over `sqlite.client`, and an entry with `db` is used as it is
- **Open errors show in the tab**, like a query error, and Refresh tries again
