import { REDACTED } from '../../../../features/network/services/redact-network.service';
import { isRedactedStorageKey } from '../../../../features/storage/services/redact-storage.service';
import type { SQLiteResult, SQLiteRow } from './query-sqlite.service';

/** The column a key-value table keeps its keys in. */
const KEY_COLUMN = 'key';

/**
 * Hides values by `storage.redactKeys`: a column whose name matches, and every other column of a row
 * whose `key` column holds a matching key, as a key-value table stores a token. NULL stays NULL, since
 * there is nothing in it to hide. A query that leaves out both the column and the `key` column can't
 * be told apart from any other, so it is shown as it came back.
 */
export function redactSQLiteRow(row: SQLiteRow): SQLiteRow {
  const keyColumn = Object.keys(row).find((column) => column.toLowerCase() === KEY_COLUMN);
  const keyValue = keyColumn === undefined ? undefined : row[keyColumn];
  const wholeRow = typeof keyValue === 'string' && isRedactedStorageKey(keyValue);

  let redacted: SQLiteRow | undefined;
  for (const column of Object.keys(row)) {
    if (row[column] == null || column === keyColumn) continue;
    if (wholeRow || isRedactedStorageKey(column)) {
      redacted ??= { ...row };
      redacted[column] = REDACTED;
    }
  }
  return redacted ?? row;
}

export function redactSQLiteResult<T extends SQLiteResult>(result: T): T {
  return { ...result, rows: result.rows.map(redactSQLiteRow) };
}
