import { quoteIdentifier, runQuery, type SQLiteDatabaseLike } from './query-sqlite.service';

let clearAllowed = false;

/** Set by `configure()` from `allowClear`. */
export function configureSQLiteClear(allowed: boolean) {
  clearAllowed = allowed;
}

export function isSQLiteClearAllowed(): boolean {
  return clearAllowed;
}

/**
 * Deletes every row of a table. Refused unless the app set `allowClear`, here rather than only
 * in the button, so no caller can clear a table the app did not agree to. Ask the user first.
 */
export async function clearSQLiteTable(
  db: SQLiteDatabaseLike,
  table: string
): Promise<{ error?: string }> {
  if (!clearAllowed)
    return { error: 'Clearing a table is off. Pass allowClear to the SQLite support to allow it.' };
  const { error } = await runQuery(db, `DELETE FROM ${quoteIdentifier(table)}`);
  return error ? { error } : {};
}
