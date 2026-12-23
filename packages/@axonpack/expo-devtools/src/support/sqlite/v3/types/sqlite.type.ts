import type {
  SQLiteClientLike,
  SQLiteDatabaseLike,
  SQLiteDatabaseRegistration,
  SQLiteResult,
  SQLiteTable,
} from '../services/query-sqlite.service';

export type SQLiteOpenResult = { db?: SQLiteDatabaseLike; error?: string };

/** A registered database under its label, opened the first time it is asked for. */
export type SQLiteDatabaseEntry = {
  name: string;
  registration: SQLiteDatabaseRegistration;
  open(): Promise<SQLiteOpenResult>;
};

export type SQLiteSupportData = {
  /** Set by `configure()`. The Files tab can add more for the session. */
  databases: SQLiteDatabaseEntry[];
  /** The support's `client`, which opens a database registered by file name. */
  client: SQLiteClientLike | undefined;
  activeIndex: number;
  /** Whether SQLite's own `sqlite_%` tables are listed. Off by default. */
  showInternal: boolean;
  tables: SQLiteTable[];
  /** The table being paged. `null` while the result on screen is the typed query's. */
  table: string | null;
  page: number;
  /** Rows in `table`, for the pager. */
  total: number;
  query: string;
  result: SQLiteResult | null;
  loading: boolean;
};

/**
 * The SQLite tab's setup. This package depends on neither `expo-sqlite` nor
 * `react-native-nitro-sqlite`, so the tab sees only the databases handed to it here, plus any the
 * Files tab opens.
 */
export type SQLiteSupportConfig = {
  /**
   * What opens a database registered by file name: the `expo-sqlite` namespace (`import * as SQLite
   * from 'expo-sqlite'`) or `NitroSQLite` from `react-native-nitro-sqlite`. A database's own
   * `client` wins over this one. The Files tab's "Open in SQLite tab" uses it too. Unset by default.
   */
  client?: SQLiteClientLike;
  /**
   * The databases to inspect. Give each an open `db`, or a file `name` (plus an optional `path`)
   * that the tab opens with `client` the first time you pick it. The tab lists their tables and
   * columns, pages through rows, and runs the SQL you type. That SQL runs as written, writes
   * included, on the app's own connection. Values that `storage.redactKeys` names are shown as
   * `[redacted]`. Empty by default.
   */
  databases?: readonly SQLiteDatabaseRegistration[];
  /**
   * Offer "Clear table", which deletes every row of the open table after a confirm. Defaults to
   * `false`, so the tab never deletes rows unless you turn this on.
   */
  allowClear?: boolean;
};
