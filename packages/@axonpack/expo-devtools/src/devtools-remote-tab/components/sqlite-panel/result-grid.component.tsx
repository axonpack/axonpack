import {
  SQLITE_MAX_RENDERED_ROWS,
  type SQLiteColumn,
  type SQLiteResult,
} from '../../../features/sqlite/services/query-sqlite.service';
import { themeStore, useThemeStore } from '../../../core/stores/theme.store';
import { formatCell, isBlob } from '../../../features/sqlite/utils/format-cell.util';
import { columnTypeLabel } from '../../../features/sqlite/utils/table-summary.util';

/**
 * The rows full width, one equal column each. A click on a row opens it whole. An open table's
 * header names each column's declared type under it and marks the primary key, as in the app.
 */
export function ResultGrid({
  result,
  columns,
  schema,
  selected,
  onSelect,
}: {
  result: SQLiteResult;
  columns: string[];
  /** The open table's columns. Absent for a typed query, which has no declared types. */
  schema?: SQLiteColumn[];
  /** The open row's index in `result.rows`. */
  selected: number | null;
  onSelect: (row: number) => void;
}) {
  const palette = useThemeStore(themeStore.getPalette);
  if (result.error) return <p className="axonpack-sqlite-error">{result.error}</p>;

  const rows = result.rows.slice(0, SQLITE_MAX_RENDERED_ROWS);
  return (
    <div
      className="axonpack-net-grid axonpack-sqlite-grid"
      style={{ gridTemplateColumns: `repeat(${columns.length || 1}, minmax(120px, 1fr))` }}>
      <div className="axonpack-net-row axonpack-net-head">
        {columns.map((column) => {
          const info = schema?.find((it) => it.name === column);
          return (
            <span key={column} title={column}>
              {info?.primaryKey && (
                <span
                  className="axonpack-material axonpack-sqlite-pk"
                  data-material="vpn-key"
                  title="Primary key"
                  style={{ color: palette.keyAccent }}
                />
              )}
              {column}
              {info?.type && <span className="axonpack-net-sub">{columnTypeLabel(info)}</span>}
            </span>
          );
        })}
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
                {isBlob(value) ? <span className="axonpack-net-badge">{text}</span> : text}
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
