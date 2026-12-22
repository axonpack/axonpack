import { SQLITE_PAGE_SIZE, type SQLiteTable } from '../services/query-sqlite.service';

/** The column line: each column with its declared type, `PK` and `NOT NULL`. */
export function describeColumns(table: SQLiteTable): string {
  return table.columns
    .map(
      (it) => `${it.name} ${it.type}${it.primaryKey ? ' PK' : ''}${it.notNull ? ' NOT NULL' : ''}`
    )
    .join(' · ');
}

export function lastPageOf(total: number): number {
  return Math.max(0, Math.ceil(total / SQLITE_PAGE_SIZE) - 1);
}

/** What the pager says between its arrows, such as `51 to 100 of 120`. */
export function pageLabel(page: number, total: number): string {
  if (total === 0) return '0 rows';
  const first = page * SQLITE_PAGE_SIZE;
  return `${first + 1} to ${Math.min(first + SQLITE_PAGE_SIZE, total)} of ${total}`;
}

export function rowCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'row' : 'rows'}`;
}
