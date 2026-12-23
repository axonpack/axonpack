import {
  quoteIdentifier,
  runQuery,
  type SQLiteDatabaseLike,
  type SQLiteRow,
  type SQLiteTable,
} from './query-sqlite.service';
import { sqliteRowsCsv } from '../utils/sqlite-csv.util';
import { sqliteRowsJson } from '../utils/sqlite-json.util';

export type SQLiteExportFormat = 'csv' | 'json';

/** Bigger than a screen's page, since nothing draws these, but still a bounded read per call. */
const EXPORT_PAGE_SIZE = 500;

/** Every row of a table, read a page at a time and redacted like the grid. */
export async function readAllRows(
  db: SQLiteDatabaseLike,
  table: string
): Promise<{ rows: SQLiteRow[]; error?: string }> {
  const rows: SQLiteRow[] = [];
  for (let offset = 0; ; offset += EXPORT_PAGE_SIZE) {
    const page = await runQuery(db, `SELECT * FROM ${quoteIdentifier(table)} LIMIT ? OFFSET ?`, [
      EXPORT_PAGE_SIZE,
      offset,
    ]);
    if (page.error) return { rows, error: page.error };
    rows.push(...page.rows);
    if (page.rows.length < EXPORT_PAGE_SIZE) return { rows };
  }
}

export function sqliteExportFileName(table: string, format: SQLiteExportFormat): string {
  return `${table.replace(/[^\w.-]+/g, '_')}-${new Date().toISOString().replace(/[:.]/g, '-')}.${format}`;
}

/** The export file's text. The in-app tab shares it; a browser tab can download it. */
export async function exportSQLiteTable(
  db: SQLiteDatabaseLike,
  table: SQLiteTable,
  format: SQLiteExportFormat
): Promise<{ text: string; error?: string }> {
  const { rows, error } = await readAllRows(db, table.name);
  if (error) return { text: '', error };
  // Columns from the schema, so an empty table still exports its header.
  const columns = table.columns.map((column) => column.name);
  return { text: format === 'csv' ? sqliteRowsCsv(columns, rows) : sqliteRowsJson(rows) };
}
