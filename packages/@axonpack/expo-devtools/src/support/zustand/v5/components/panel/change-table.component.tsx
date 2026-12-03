import { ChangeTableRow } from './change-table-row.component';
import type { Matcher } from '../../../../../core/utils/text-search.util';
import type { ZustandChangeEntry } from '../../types/zustand.type';

const COLUMNS = '70px minmax(100px, 1fr) minmax(140px, 3fr)';

/** The changes, newest first. Every row is drawn: the store keeps 200 at most. */
export function ChangeTable({
  visible,
  total,
  matcher,
  selectedId,
  onSelect,
}: {
  visible: ZustandChangeEntry[];
  total: number;
  matcher: Matcher | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <details open className="axonpack-net-section">
      <summary>Changes ({visible.length})</summary>
      <div className="axonpack-net-grid" style={{ gridTemplateColumns: COLUMNS }}>
        <div className="axonpack-net-row axonpack-net-head">
          <span>Time</span>
          <span>Store</span>
          <span>Changed</span>
        </div>
        {visible.map((entry) => (
          <ChangeTableRow
            key={entry.id}
            entry={entry}
            matcher={matcher}
            selected={entry.id === selectedId}
            onSelect={onSelect}
          />
        ))}
        {visible.length === 0 && (
          <p className="axonpack-net-empty">
            {total === 0 ? 'No changes recorded yet' : 'No changes match your filter'}
          </p>
        )}
      </div>
    </details>
  );
}
