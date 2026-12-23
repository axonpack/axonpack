import type { SQLiteColumn } from '../services/query-sqlite.service';

/** What a header says under a column's name: its declared type, and `NOT NULL`. */
export function columnTypeLabel({ type, notNull }: Partial<SQLiteColumn>): string {
  return [type, notNull && 'NOT NULL'].filter(Boolean).join(' ');
}

export function rowCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'row' : 'rows'}`;
}
