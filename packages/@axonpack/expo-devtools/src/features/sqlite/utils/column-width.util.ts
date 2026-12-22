import type { SQLiteColumn } from '../services/query-sqlite.service';

/** About one character of the 12px header text, so a column is never narrower than its name. */
const CHAR_WIDTH = 7.5;
/** The cell's horizontal padding, and the key icon beside a primary key's name. */
const PADDING = 24;
const KEY_ICON = 15;
const MAX_WIDTH = 240;

/** Roughly SQLite's type affinity rules, by the declared type's name. */
function typeWidth(type = '', name: string): number {
  const upper = type.toUpperCase();
  if (upper.includes('INT') || /REAL|FLOA|DOUB|NUM|DEC|BOOL/.test(upper)) return 80;
  if (upper.includes('BLOB')) return 120;
  // A timestamp stored as TEXT is a full `2026-12-22 16:31:18`, so a name like `created_at` says so.
  if (/DATE|TIME/.test(upper) || /(_at|date|time)$/i.test(name)) return 170;
  // TEXT, VARCHAR and a typed query's columns, which have no declared type.
  return 150;
}

/**
 * One width per column, shared by the header and the cells: narrow for numbers, wider for text,
 * at least the name, at most `MAX_WIDTH`. When they all fit, the spare width is shared out in the
 * same proportions so the grid fills the panel; when they don't, the grid scrolls sideways.
 */
export function columnWidths(
  columns: readonly (Pick<SQLiteColumn, 'name'> & Partial<SQLiteColumn>)[],
  gridWidth: number
): number[] {
  const widths = columns.map((column) => {
    const name = column.name.length * CHAR_WIDTH + PADDING + (column.primaryKey ? KEY_ICON : 0);
    return Math.min(MAX_WIDTH, Math.max(typeWidth(column.type, column.name), Math.ceil(name)));
  });
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (total === 0 || total >= gridWidth) return widths;
  return widths.map((width) => (width * gridWidth) / total);
}
