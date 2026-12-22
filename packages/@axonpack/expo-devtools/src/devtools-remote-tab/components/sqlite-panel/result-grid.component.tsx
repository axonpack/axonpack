import type { SQLiteResult } from '../../../features/sqlite/services/query-sqlite.service';
import { formatCell } from '../../../features/sqlite/utils/format-cell.util';

/** Drawing is what costs, so a typed `SELECT *` on a big table stops here. The app's cap too. */
const MAX_RENDERED_ROWS = 500;

/** The rows full width, one equal column each. A click on a row opens it whole. */
export function ResultGrid({
  result,
  columns,
  selected,
  onSelect,
}: {
  result: SQLiteResult;
  columns: string[];
  /** The open row's index in `result.rows`. */
  selected: number | null;
  onSelect: (row: number) => void;
}) {
  if (result.error) return <p className="axonpack-sqlite-error">{result.error}</p>;

  const rows = result.rows.slice(0, MAX_RENDERED_ROWS);
  return (
    <div
      className="axonpack-net-grid"
      style={{ gridTemplateColumns: `repeat(${columns.length || 1}, minmax(120px, 1fr))` }}>
      <div className="axonpack-net-row axonpack-net-head">
        {columns.map((column) => (
          <span key={column} title={column}>
            {column}
          </span>
        ))}
      </div>
      {rows.map((row, index) => (
        <div
          key={index}
          className="axonpack-net-row axonpack-sqlite-row"
          data-selected={selected === index || undefined}
          onClick={() => onSelect(index)}>
          {columns.map((column) => {
            const value = row[column];
            const text = formatCell(value);
            return (
              <span
                key={column}
                className={value == null ? 'axonpack-sqlite-null' : undefined}
                title={text}>
                {text}
              </span>
            );
          })}
        </div>
      ))}
      {rows.length === 0 && <p className="axonpack-net-empty">No rows</p>}
      {result.rows.length > rows.length && (
        <p className="axonpack-net-empty">
          {`Showing ${rows.length} of ${result.rows.length} rows. Add a LIMIT to see the rest.`}
        </p>
      )}
    </div>
  );
}
