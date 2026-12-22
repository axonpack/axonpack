import { sqliteStore, type SQLiteState } from '../../../features/sqlite/stores/sqlite.store';

/**
 * The pickers come first, flush left, and the actions sit at the right end. A single database or
 * table is named rather than offered, as in the app.
 */
export function SqliteToolbar({
  databases,
  activeIndex,
  tables,
  table,
  loading,
}: Pick<SQLiteState, 'databases' | 'activeIndex' | 'tables' | 'table' | 'loading'>) {
  return (
    <div className="axonpack-net-bar" role="toolbar" aria-label="SQLite">
      {databases.length > 1 ? (
        <span className="axonpack-net-select axonpack-sto-store" title="Database">
          <select
            aria-label="Database"
            value={String(activeIndex)}
            onChange={(event) => sqliteStore.selectDatabase(Number(event.target.value))}>
            {databases.map(({ name }, index) => (
              <option key={index} value={String(index)}>
                {name}
              </option>
            ))}
          </select>
        </span>
      ) : (
        <strong className="axonpack-sto-store-name">{databases[activeIndex]?.name}</strong>
      )}
      {tables.length > 1 ? (
        <span className="axonpack-net-select" title="Table">
          <select
            aria-label="Table"
            value={table ?? ''}
            onChange={(event) => sqliteStore.openTable(event.target.value)}>
            {table === null && <option value="">Query result</option>}
            {tables.map(({ name }) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </span>
      ) : (
        <span className="axonpack-sto-store-name">{tables[0]?.name}</span>
      )}
      <span className="axonpack-net-spacer" />
      {loading && <span className="axonpack-sto-read">Loading…</span>}
      <button
        className="axonpack-sto-text-button"
        title="Read the tables again"
        onClick={() => sqliteStore.loadTables()}>
        <span className="axonpack-material" data-material="refresh" />
        Refresh
      </button>
    </div>
  );
}
