# Database

The SQLite tab: the tables in each `expo-sqlite` or `react-native-nitro-sqlite` database the app registers, and a box to run SQL
in. This note also says why it is not part of the Storage tab.

## Features

- [x] Register the databases you use, each under a name
- [x] Lists every table and view with its columns
- [x] Pages through a table's rows
- [x] Runs a typed query and shows its rows, or the error SQLite gave back
- [x] The same tab in React Native DevTools
- [ ] Edit a row in place
- [ ] Export a result

## Decisions worth knowing

- **A table is not a key list.** The Storage tab reads keys and values from a store that can
  enumerate itself; a database needs schema, a query, and paging through rows that will not fit in
  memory. Squeezing SQLite into a key-value adapter would give a worse version of both.
- **It follows the same registration rule.** `expo-sqlite` is a separate install with its own native
  code, so a database comes in through the config the way the storage adapters do, and this package
  still depends on nothing. The handle is held only once the devtools start, and the tab is hidden
  while nothing is registered: an app without SQLite has nothing it could show.
- **It asks for one method.** Everything goes through `getAllAsync` (expo-sqlite) or `executeAsync`
  (nitro-sqlite, rows in `rows._array`), which run any statement and return rows. The tables and their columns come from one query on `sqlite_master` joined to
  `pragma_table_info`, not one per table.
- **An error is a result, not a throw.** SQL typed into a box is expected to be wrong
  sometimes, so SQLite's message is shown where the rows would be.
- **A read that loses a race is dropped.** A slow `COUNT(*)` on a big table must not land on top of
  the table picked after it.
- **Paging is LIMIT and OFFSET.** That walks every skipped row, so a deep page of a huge table is slow.
  Paging on `rowid` would be faster, but views and `WITHOUT ROWID` tables have none.
