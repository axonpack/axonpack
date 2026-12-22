import { blobLabel } from './format-cell.util';
import type { SQLiteRow } from '../services/query-sqlite.service';

/** A row with each BLOB swapped for its label, since `JSON.stringify` would list every byte. */
function jsonSafeRow(row: SQLiteRow): SQLiteRow {
  const safe: SQLiteRow = {};
  for (const [column, value] of Object.entries(row)) {
    safe[column] = value instanceof Uint8Array ? blobLabel(value) : value;
  }
  return safe;
}

/** One row as pretty JSON, for copying or sharing from the row sheet. */
export function sqliteRowJson(row: SQLiteRow): string {
  return JSON.stringify(jsonSafeRow(row), null, 2);
}

/** A whole table as a pretty JSON array of rows. */
export function sqliteRowsJson(rows: readonly SQLiteRow[]): string {
  return JSON.stringify(rows.map(jsonSafeRow), null, 2);
}
