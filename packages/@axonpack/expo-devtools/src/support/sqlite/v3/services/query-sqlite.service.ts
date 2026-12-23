import { redactSQLiteResult } from './redact-sqlite.service';
import { PAGE_SIZE } from '../../../../core/utils/page.util';

/**
 * The least of an open database the tab needs, so this package depends on neither driver. Either an
 * `expo-sqlite` `SQLiteDatabase` (`getAllAsync`) or a `react-native-nitro-sqlite` connection
 * (`executeAsync`, rows in `rows._array`, or through `rows.item(i)` where there is no `_array`).
 */
export type SQLiteDatabaseLike =
  | { getAllAsync(source: string, params: (string | number)[]): Promise<unknown[]> }
  | {
      executeAsync(
        source: string,
        params?: (string | number)[]
      ): Promise<{
        rows?: { _array?: unknown[]; length?: number; item?(index: number): unknown };
      }>;
    };

/**
 * What the tab opens a database by name with, checked by shape like `SQLiteDatabaseLike`. Either the
 * `expo-sqlite` namespace (`openDatabaseAsync`) or `NitroSQLite` from `react-native-nitro-sqlite`
 * (`open`).
 */
export type SQLiteClientLike =
  | {
      openDatabaseAsync(
        name: string,
        options?: undefined,
        directory?: string
      ): Promise<SQLiteDatabaseLike>;
    }
  | {
      open(options: {
        name: string;
        location?: string;
        connection?: 'independent';
      }): SQLiteDatabaseLike;
    };

/** One database the SQLite tab can see, as registered in the support's `databases`. */
export type SQLiteDatabaseRegistration =
  | {
      /** The label in the tab. Usually the file name. */
      name: string;
      /** The open database, as `openDatabaseAsync` / `openDatabaseSync` returned it. */
      db: SQLiteDatabaseLike;
    }
  | {
      /** The file name, which the tab opens the first time you pick it. Also its label. */
      name: string;
      /** Its folder: `directory` for expo-sqlite, `location` for nitro. The driver's default when unset. */
      path?: string;
      /** Opens this one instead of the support's `client`. */
      client?: SQLiteClientLike;
    };

/**
 * Hands back the registered connection, or opens the file with its own client or the root one.
 * Errors come back as text, like a query's.
 */
export async function openSQLiteDatabase(
  entry: SQLiteDatabaseRegistration,
  rootClient?: SQLiteClientLike
): Promise<{ db?: SQLiteDatabaseLike; error?: string }> {
  if ('db' in entry) return { db: entry.db };
  const client = entry.client ?? rootClient;
  if (!client) {
    return {
      error: `No client to open ${entry.name}. Pass a client to the SQLite support, or give this database its own client or db.`,
    };
  }
  try {
    if ('openDatabaseAsync' in client) {
      return { db: await client.openDatabaseAsync(entry.name, undefined, entry.path) };
    }
    // nitro throws "already open" on a second default connection to a name the app already opened,
    // so the tab takes an independent one to the same file.
    return {
      db: client.open({ name: entry.name, location: entry.path, connection: 'independent' }),
    };
  } catch (error) {
    return { error: messageOf(error) };
  }
}

export type SQLiteColumn = {
  name: string;
  /** The declared type, as written in the schema. `''` when none was declared. */
  type: string;
  notNull: boolean;
  primaryKey: boolean;
};

export type SQLiteTable = {
  name: string;
  type: 'table' | 'view';
  columns: SQLiteColumn[];
};

export type SQLiteRow = Record<string, unknown>;

/** What a read or a query came back with. `error` is SQLite's own message; nothing here throws. */
export type SQLiteResult = {
  columns: string[];
  rows: SQLiteRow[];
  error?: string;
};

/**
 * A typed query's rows are all in memory by the time they come back, but drawing them is what costs.
 * A table is paged; this only guards a typed `SELECT *` on a big one.
 */
export const SQLITE_MAX_RENDERED_ROWS = 500;

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function quoteIdentifier(name: string) {
  return `"${name.replace(/"/g, '""')}"`;
}

async function readRows(db: SQLiteDatabaseLike, sql: string, params: (string | number)[]) {
  if ('getAllAsync' in db) return db.getAllAsync(sql, params);
  const { rows } = await db.executeAsync(sql, params);
  if (!rows) return [];
  if (rows._array) return rows._array;
  return Array.from({ length: rows.length ?? 0 }, (_, index) => rows.item?.(index));
}

/** Rows as SQLite returned them, before redaction. Only for reading the schema. */
async function execute(
  db: SQLiteDatabaseLike,
  sql: string,
  params: (string | number)[] = []
): Promise<SQLiteResult> {
  try {
    const rows = (await readRows(db, sql, params)) as SQLiteRow[];
    // Every row of one result has the same keys, so the first one names the columns. A query that
    // returns nothing has no columns to name, which is also what SQLite would say.
    return { columns: rows[0] ? Object.keys(rows[0]) : [], rows };
  } catch (error) {
    return { columns: [], rows: [], error: messageOf(error) };
  }
}

/** Runs any SQL, writes included. Values `storage.redactKeys` names come back redacted. */
export async function runQuery(
  db: SQLiteDatabaseLike,
  sql: string,
  params: (string | number)[] = []
): Promise<SQLiteResult> {
  return redactSQLiteResult(await execute(db, sql, params));
}

type ColumnInfoRow = {
  tableName: string;
  tableType: 'table' | 'view';
  name: string;
  type: string;
  required: number;
  pk: number;
};

/**
 * Every table and view, with its columns, in one query rather than one per table. SQLite's own
 * `sqlite_%` tables (`sqlite_sequence`, `sqlite_stat1`) are left out unless `includeInternal` is set.
 */
export async function listTables(
  db: SQLiteDatabaseLike,
  { includeInternal = false }: { includeInternal?: boolean } = {}
): Promise<{ tables: SQLiteTable[]; error?: string }> {
  // `_` is a LIKE wildcard, so it is escaped to match only the real prefix.
  const internal = includeInternal ? '' : ` AND m.name NOT LIKE 'sqlite\\_%' ESCAPE '\\'`;
  const { rows, error } = await execute(
    db,
    `SELECT m.name AS tableName, m.type AS tableType, p.name AS name, p.type AS type,
            p."notnull" AS required, p.pk AS pk
       FROM sqlite_master AS m
       JOIN pragma_table_info(m.name) AS p
      WHERE m.type IN ('table', 'view')${internal}
      ORDER BY m.name, p.cid`
  );
  if (error) return { tables: [], error };

  const tables: SQLiteTable[] = [];
  for (const row of rows as ColumnInfoRow[]) {
    let table = tables.at(-1);
    if (table?.name !== row.tableName) {
      table = { name: row.tableName, type: row.tableType, columns: [] };
      tables.push(table);
    }
    table.columns.push({
      name: row.name,
      type: row.type,
      notNull: row.required === 1,
      primaryKey: row.pk > 0,
    });
  }
  return { tables };
}

// TODO(sqlite): LIMIT/OFFSET walks every skipped row, so a deep page of a huge table is slow. Keyset
// paging on rowid would fix that, but views and WITHOUT ROWID tables have no rowid to page on.
export async function readPage(
  db: SQLiteDatabaseLike,
  table: string,
  page: number
): Promise<SQLiteResult & { total: number }> {
  const quoted = quoteIdentifier(table);
  const count = await execute(db, `SELECT COUNT(*) AS count FROM ${quoted}`);
  if (count.error) return { ...count, total: 0 };

  const result = await runQuery(db, `SELECT * FROM ${quoted} LIMIT ? OFFSET ?`, [
    PAGE_SIZE,
    page * PAGE_SIZE,
  ]);
  return { ...result, total: Number(count.rows[0]?.count ?? 0) };
}
