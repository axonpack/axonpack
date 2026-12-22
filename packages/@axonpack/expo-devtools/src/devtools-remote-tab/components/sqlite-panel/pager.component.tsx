import { SQLITE_PAGE_SIZE } from '../../../features/sqlite/services/query-sqlite.service';
import { sqliteStore } from '../../../features/sqlite/stores/sqlite.store';

/** The open table's schema and its page controls, or a typed query's row count. */
export function Pager({
  columns,
  page,
  total,
}: {
  /** The open table's schema line. `null` while a typed query's result is on screen. */
  columns: string | null;
  page: number;
  total: number;
}) {
  const lastPage = Math.max(0, Math.ceil(total / SQLITE_PAGE_SIZE) - 1);
  const firstRow = page * SQLITE_PAGE_SIZE;
  return (
    <div className="axonpack-net-bar axonpack-net-summary">
      <span className="axonpack-sqlite-schema" title={columns ?? undefined}>
        {columns}
      </span>
      <button
        className="axonpack-net-button"
        data-icon="triangle-right"
        style={{ transform: 'scaleX(-1)' }}
        title="Previous page"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => sqliteStore.setPage(page - 1)}
      />
      <span>
        {total === 0
          ? '0 rows'
          : `${firstRow + 1} to ${Math.min(firstRow + SQLITE_PAGE_SIZE, total)} of ${total}`}
      </span>
      <button
        className="axonpack-net-button"
        data-icon="triangle-right"
        title="Next page"
        aria-label="Next page"
        disabled={page >= lastPage}
        onClick={() => sqliteStore.setPage(page + 1)}
      />
    </div>
  );
}
