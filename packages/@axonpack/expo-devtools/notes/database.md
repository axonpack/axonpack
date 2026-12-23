# Database

The SQLite tab: the tables in each `expo-sqlite` or `react-native-nitro-sqlite` database the app registers, and a box to run SQL
in. This note also says why it is not part of the Storage tab.

## Features

- [x] Register the databases you use, each under a name
- [x] Or register a file name and let the tab open it with `sqlite.client` (or the entry's own client) on first pick
- [x] A database file opened from the Files tab joins the list for the session
- [x] Lists every table and view with its columns
- [x] Pages through a table's rows
- [x] Runs a typed query and shows its rows, or the error SQLite gave back
- [x] Shows a tapped row in full, and copies or shares it as JSON
- [x] Redacts values by `storage.redactKeys`
- [x] Hides SQLite's own `sqlite_` tables behind a toggle
- [x] Exports the open table as CSV or JSON
- [x] Clears a table, only with `sqlite.allowClear` and after a confirm
- [x] The same tab in React Native DevTools
- [ ] A `sqlite` topic for the `devtools` command line tool. There is none yet, so an agent can't
      read the databases.
- [ ] Edit a row in place
- [ ] Export a typed query's result

## Decisions worth knowing

- **A table is not a key list.** The Storage tab reads keys and values from a store that can
  enumerate itself; a database needs schema, a query, and paging through rows that will not fit in
  memory. Squeezing SQLite into a key-value adapter would give a worse version of both.
- **It follows the same registration rule.** `expo-sqlite` is a separate install with its own native
  code, so a database comes in through the config the way the storage adapters do, and this package
  still depends on nothing. The handle is held only once the devtools start, and the tab is hidden
  while nothing is registered: an app without SQLite has nothing it could show.
- **A file name is opened late, and once.** An entry without `db` is opened with its own `client`, or
  `sqlite.client`, the first time it is picked, and the connection is kept for the session. A failed
  open is not kept, so Refresh tries again, and its error shows like a query's. With nitro-sqlite the
  tab asks for `connection: 'independent'`: its default `open()` throws "already open" on a name the
  app has open (checked in 10.5.1's `HybridNitroSQLite::open` and `openDatabaseQueue`).
- **It asks for one method.** Everything goes through `getAllAsync` (expo-sqlite) or `executeAsync`
  (nitro-sqlite, rows in `rows._array`), which run any statement and return rows. The tables and their columns come from one query on `sqlite_master` joined to
  `pragma_table_info`, not one per table.
- **An error is a result, not a throw.** SQL typed into a box is expected to be wrong
  sometimes, so SQLite's message is shown where the rows would be.
- **A read that loses a race is dropped.** A slow `COUNT(*)` on a big table must not land on top of
  the table picked after it.
- **Paging is LIMIT and OFFSET.** That walks every skipped row, so a deep page of a huge table is slow.
  Paging on `rowid` would be faster, but views and `WITHOUT ROWID` tables have none.
- **Redaction reuses Storage's list.** `storage.redactKeys` already names the app's secrets, and a
  key-value table holds the same keys a store would. A matching column name, or a matching `key`
  column, hides the rest of the row. It happens in `runQuery`, so every reader after it, export
  included, sees only the redacted value. A query that selects neither can't be caught.
- **Clearing is refused below the button.** `clearSQLiteTable` checks `sqlite.allowClear` itself, so
  no caller can delete rows the app did not agree to.
- **Export reads in pages of 500**, so a big table is not one huge read, and holds the rows only long
  enough to build the file.
- **expo-sqlite runs one statement.** `getAllAsync` prepares only the first statement of SQL that holds
  several, so the rest of a pasted script is ignored.
