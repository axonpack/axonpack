import { useEffect, useState } from 'react';

import { Pager } from './pager.component';
import { QueryBox } from './query-box.component';
import { ResultGrid } from './result-grid.component';
import { RowDetail } from './row-detail.component';
import { SQLITE_PANEL_CSS } from './sqlite-panel-css.const';
import { SqliteToolbar } from './toolbar.component';
import { sqliteStore, useSQLiteStore } from '../../../features/sqlite/stores/sqlite.store';
import { describeColumns, rowCountLabel } from '../../../features/sqlite/utils/table-summary.util';
import { NETWORK_PANEL_CSS } from '../../constants/network-panel-css.const';
import { SplitResizer } from '../network-panel/split-resizer.component';
import { STORAGE_PANEL_CSS } from '../storage-panel/storage-panel-css.const';

/** The grid's width beside an open row, and the least a drag leaves it. Wider than Storage's list, since a row has many columns. */
const GRID_WIDTH = 420;
const GRID_MIN = 120;

/**
 * The app's SQLite tab in Chrome's strip, over the same `sqliteStore`: the database, the table, the
 * page and the typed query are shared with the app. Which row is open is this surface's own.
 */
export function SqlitePanel() {
  const {
    databases,
    activeIndex,
    showInternal,
    tables,
    table,
    page,
    total,
    query,
    result,
    loading,
  } = useSQLiteStore();
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [gridWidth, setGridWidth] = useState(GRID_WIDTH);
  const [resizing, setResizing] = useState(false);

  // Read on open, as the app does: a database nobody looks at is never queried.
  useEffect(() => {
    sqliteStore.loadTables();
  }, []);

  // Another page, table or query means the open row is gone.
  const [shown, setShown] = useState(result);
  if (result !== shown) {
    setShown(result);
    setOpenRow(null);
  }

  const openTable = tables.find((it) => it.name === table);
  // A table's columns come from its schema, so an empty table still shows its header.
  const columns = openTable ? openTable.columns.map((it) => it.name) : (result?.columns ?? []);
  const row = openRow !== null ? result?.rows[openRow] : undefined;

  // Asked in the tab, not through `Alert`, which would open on the device.
  async function clear() {
    setClearing(true);
    setClearError(null);
    const error = await sqliteStore.clearTable();
    setClearing(false);
    if (error) setClearError(error);
    else setConfirming(false);
  }

  return (
    <div className="axonpack-net axonpack-sto">
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{STORAGE_PANEL_CSS}</style>
      <style>{SQLITE_PANEL_CSS}</style>
      <SqliteToolbar
        databases={databases}
        activeIndex={activeIndex}
        showInternal={showInternal}
        tables={tables}
        table={table}
        loading={loading}
        onClear={() => setConfirming(true)}
      />
      {confirming && table !== null && (
        <div className="axonpack-sto-confirm" role="alertdialog">
          <span>{clearError ?? `Delete every row of "${table}"? This can't be undone.`}</span>
          <button
            className="axonpack-net-action"
            disabled={clearing}
            onClick={() => {
              setConfirming(false);
              setClearError(null);
            }}>
            Cancel
          </button>
          <button
            className="axonpack-net-action"
            data-tone="error"
            disabled={clearing}
            onClick={clear}>
            {clearing ? 'Clearing…' : 'Clear table'}
          </button>
        </div>
      )}
      <QueryBox query={query} />
      {openTable ? (
        <>
          <div className="axonpack-net-bar axonpack-sqlite-meta">
            <span className="axonpack-sqlite-schema" title={describeColumns(openTable)}>
              {describeColumns(openTable)}
            </span>
          </div>
          <Pager page={page} total={total} />
        </>
      ) : (
        result &&
        !result.error && (
          <div className="axonpack-net-bar axonpack-sqlite-meta">
            <span>{rowCountLabel(result.rows.length)}</span>
          </div>
        )
      )}
      <div className="axonpack-net-main">
        <div
          className="axonpack-net-body"
          style={
            row
              ? {
                  flex: 'none',
                  width: `max(${GRID_MIN}px, calc(${gridWidth}px + var(--net-split-drag, 0px)))`,
                }
              : undefined
          }>
          {result && (
            <ResultGrid
              result={result}
              columns={columns}
              schema={openTable?.columns}
              selected={row ? openRow : null}
              onSelect={setOpenRow}
            />
          )}
          {!result && (loading || tables.length === 0) && (
            <p className="axonpack-net-empty">
              {loading ? 'Reading…' : 'This database has no tables'}
            </p>
          )}
        </div>
        {row && (
          <>
            <SplitResizer
              width={gridWidth}
              dragging={resizing}
              onStart={() => setResizing(true)}
              onEnd={(delta) => {
                if (delta !== undefined) setGridWidth((width) => Math.max(GRID_MIN, width + delta));
                setResizing(false);
              }}
            />
            <RowDetail
              title={table ?? 'Query result'}
              row={row}
              columns={columns}
              onClose={() => setOpenRow(null)}
            />
          </>
        )}
      </div>
    </div>
  );
}
