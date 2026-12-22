import { sqliteStore } from '../../../features/sqlite/stores/sqlite.store';
import { lastPageOf, pageLabel } from '../../../features/sqlite/utils/table-summary.util';

/** The open table's page controls, at the right end as in the app. */
export function Pager({ page, total }: { page: number; total: number }) {
  return (
    <div className="axonpack-net-bar axonpack-sqlite-meta">
      <span className="axonpack-net-spacer" />
      <button
        className="axonpack-net-button"
        data-icon="triangle-right"
        style={{ transform: 'scaleX(-1)' }}
        title="Previous page"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => sqliteStore.setPage(page - 1)}
      />
      <span>{pageLabel(page, total)}</span>
      <button
        className="axonpack-net-button"
        data-icon="triangle-right"
        title="Next page"
        aria-label="Next page"
        disabled={page >= lastPageOf(total)}
        onClick={() => sqliteStore.setPage(page + 1)}
      />
    </div>
  );
}
