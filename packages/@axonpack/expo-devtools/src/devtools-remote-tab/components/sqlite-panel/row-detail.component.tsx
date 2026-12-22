import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';

import { isTreeValue, parseStoredJson } from '../../../core/utils/stored-json.util';
import type { SQLiteRow } from '../../../features/sqlite/services/query-sqlite.service';
import { formatCell } from '../../../features/sqlite/utils/format-cell.util';
import { sqliteRowJson } from '../../../features/sqlite/utils/sqlite-json.util';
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
        <span className="axonpack-net-spacer" />
        <button
          className="axonpack-net-button"
          data-icon="copy"
          title="Copy the row as JSON"
          aria-label="Copy the row as JSON"
          {...{ [COPY_ATTRIBUTE]: sqliteRowJson(row) }}
        />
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
