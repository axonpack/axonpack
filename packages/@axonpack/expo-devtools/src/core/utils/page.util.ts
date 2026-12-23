/** Rows or files a page shows, in the SQLite tab and the Files tab alike. */
export const PAGE_SIZE = 50;

export function lastPageOf(total: number): number {
  return Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
}

/** What the pager says between its arrows, such as `51 to 100 of 120`. */
export function pageLabel(page: number, total: number): string {
  if (total === 0) return '0 rows';
  const first = page * PAGE_SIZE;
  return `${first + 1} to ${Math.min(first + PAGE_SIZE, total)} of ${total}`;
}
