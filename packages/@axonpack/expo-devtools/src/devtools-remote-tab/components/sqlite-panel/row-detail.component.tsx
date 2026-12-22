import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';

import type { SQLiteRow } from '../../../features/sqlite/services/query-sqlite.service';
import { formatCell } from '../../../features/sqlite/utils/format-cell.util';
import { isTreeValue, parseStoredJson } from '../../../features/storage/utils/classify-value.util';
import { JsonTree } from '../network-panel/request-detail/json-tree.component';

/**
 * The app's row sheet, as a pane beside the grid: every column with its whole value, JSON drawn as
 * a tree the way the Storage pane draws a key.
 */
export function RowDetail({
  title,
  row,
  columns,
  onClose,
}: {
  title: string;
  row: SQLiteRow;
  columns: string[];
  onClose: () => void;
}) {
  return (
    <div className="axonpack-net-detail">
      <div className="axonpack-net-detail-bar">
        <button
          className="axonpack-net-button axonpack-net-detail-close"
          data-icon="cross"
          title="Close"
          aria-label="Close"
          onClick={onClose}
        />
        <span className="axonpack-net-detail-title">{title}</span>
      </div>
      <div className="axonpack-net-detail-body">
        {columns.map((column) => {
          const text = formatCell(row[column]);
          const parsed = typeof row[column] === 'string' ? parseStoredJson(text) : null;
          return (
            <section key={column}>
              <div className="axonpack-sto-tools">
                <span className="axonpack-sqlite-column">{column}</span>
                <button
                  className="axonpack-net-button"
                  data-icon="copy"
                  title="Copy value"
                  {...{ [COPY_ATTRIBUTE]: text }}
                />
              </div>
              {parsed !== null && isTreeValue(parsed) ? (
                <JsonTree value={parsed} />
              ) : (
                <pre
                  className={`axonpack-net-code${row[column] == null ? ' axonpack-sqlite-null' : ''}`}>
                  {text}
                </pre>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
