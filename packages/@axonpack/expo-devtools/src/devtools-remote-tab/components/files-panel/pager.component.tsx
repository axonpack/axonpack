import { fileSystemStore } from '../../../features/file-system/stores/file-system.store';
import { lastPageOf, pageLabel } from '../../../support/sqlite/v3/utils/table-summary.util';

/** The folder's page controls, at the right end as in the app. */
export function FilesPager({ page, total }: { page: number; total: number }) {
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
        onClick={() => fileSystemStore.setPage(page - 1)}
      />
      <span>{pageLabel(page, total)}</span>
      <button
        className="axonpack-net-button"
        data-icon="triangle-right"
        title="Next page"
        aria-label="Next page"
        disabled={page >= lastPageOf(total)}
        onClick={() => fileSystemStore.setPage(page + 1)}
      />
    </div>
  );
}
