import { blobLabel } from './format-cell.util';
import type { SQLiteRow } from '../services/query-sqlite.service';

function csvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = value instanceof Uint8Array ? blobLabel(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180 CSV: a header row, then one line per row. NULL is an empty field. */
export function sqliteRowsCsv(columns: readonly string[], rows: readonly SQLiteRow[]): string {
  const lines = [columns, ...rows.map((row) => columns.map((column) => row[column]))];
  return lines.map((line) => line.map(csvField).join(',')).join('\r\n');
}
