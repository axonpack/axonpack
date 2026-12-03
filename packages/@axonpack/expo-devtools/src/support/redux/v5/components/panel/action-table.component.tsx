import { ActionTableRow } from './action-table-row.component';
import type { Matcher } from '../../../../../core/utils/text-search.util';
import type { ReduxActionEntry } from '../../types/redux.type';

const COLUMNS = '70px minmax(120px, 1fr) minmax(120px, 2fr)';

/** The actions, newest first. Every row is drawn: the store keeps 200 at most. */
export function ActionTable({
  visible,
  total,
  matcher,
  selectedId,
  onSelect,
}: {
  visible: ReduxActionEntry[];
  total: number;
  matcher: Matcher | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <details open className="axonpack-net-section">
      <summary>Actions ({visible.length})</summary>
      <div className="axonpack-net-grid" style={{ gridTemplateColumns: COLUMNS }}>
        <div className="axonpack-net-row axonpack-net-head">
          <span>Time</span>
          <span>Type</span>
          <span>Payload</span>
        </div>
        {visible.map((entry) => (
          <ActionTableRow
            key={entry.id}
            entry={entry}
            matcher={matcher}
            selected={entry.id === selectedId}
            onSelect={onSelect}
          />
        ))}
        {visible.length === 0 && (
          <p className="axonpack-net-empty">
            {total === 0 ? 'No actions recorded yet' : 'No actions match your filter'}
          </p>
        )}
      </div>
    </details>
  );
}
