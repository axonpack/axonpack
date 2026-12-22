import { useEffect, useState } from 'react';

import { CellDetail } from './cell-detail.component';
import { Pager } from './pager.component';
import { QueryBox } from './query-box.component';
import { ResultGrid, type OpenCell } from './result-grid.component';
import { SQLITE_PANEL_CSS } from './sqlite-panel-css.const';
import { SqliteToolbar } from './toolbar.component';
import { sqliteStore, useSQLiteStore } from '../../../features/sqlite/stores/sqlite.store';
import { NETWORK_PANEL_CSS } from '../../constants/network-panel-css.const';
import { STORAGE_PANEL_CSS } from '../storage-panel/storage-panel-css.const';

/**
 * The app's SQLite tab in Chrome's strip, over the same `sqliteStore`: the database, the table, the
 * page and the typed query are shared with the app. Which cell is open is this surface's own.
 */
export function SqlitePanel() {
  const { databases, activeIndex, tables, table, page, total, query, result, loading } =
    useSQLiteStore();
  const [cell, setCell] = useState<OpenCell | null>(null);

  // Read on open, as the app does: a database nobody looks at is never queried.
  useEffect(() => {
    sqliteStore.loadTables();
  }, []);

  // Another page, table or query means the open cell's row is gone.
  const [shown, setShown] = useState(result);
  if (result !== shown) {
    setShown(result);
    setCell(null);
  }

  const openTable = tables.find((it) => it.name === table);
  // A table's columns come from its schema, so an empty table still shows its header.
  const columns = openTable ? openTable.columns.map((it) => it.name) : (result?.columns ?? []);
  const schema = openTable
    ? openTable.columns
        .map(
          (it) =>
            `${it.name} ${it.type}${it.primaryKey ? ' PK' : ''}${it.notNull ? ' NOT NULL' : ''}`
        )
        .join(' · ')
    : null;
  const open = cell && result ? result.rows[cell.row] : undefined;

  return (
    <div className="axonpack-net axonpack-sto">
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{STORAGE_PANEL_CSS}</style>
      <style>{SQLITE_PANEL_CSS}</style>
      <SqliteToolbar
        databases={databases}
        activeIndex={activeIndex}
        tables={tables}
        table={table}
        loading={loading}
      />
      <QueryBox query={query} />
      {openTable ? (
        <Pager columns={schema} page={page} total={total} />
      ) : (
        result &&
        !result.error && (
          <div className="axonpack-net-bar axonpack-net-summary">
            <span>{`${result.rows.length} ${result.rows.length === 1 ? 'row' : 'rows'}`}</span>
          </div>
        )
      )}
      <div className="axonpack-net-main">
        <div className="axonpack-net-body">
          {result && (
            <ResultGrid result={result} columns={columns} selected={cell} onSelect={setCell} />
          )}
        </div>
        {cell && open && (
          <CellDetail
            column={cell.column}
            value={open[cell.column]}
            onClose={() => setCell(null)}
          />
        )}
      </div>
    </div>
  );
}
