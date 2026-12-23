import { useState } from 'react';

import { isSQLiteClearAllowed } from '../../services/clear-sqlite-table.service';
import {
  exportSQLiteTable,
  sqliteExportFileName,
  type SQLiteExportFormat,
} from '../../services/export-sqlite-table.service';
import { sqliteStore } from '../../stores/sqlite.store';
import type { SQLiteSupportData } from '../../types/sqlite.type';
import { Checkbox } from '../../../../../devtools-remote-tab/components/network-panel/checkbox.component';

const FORMATS: SQLiteExportFormat[] = ['csv', 'json'];

/**
 * The pickers come first, flush left, and the actions sit at the right end. A single database or
 * table is named rather than offered, as in the app.
 */
export function SqliteToolbar({
  databases,
  activeIndex,
  showInternal,
  tables,
  table,
  loading,
  onClear,
}: Pick<
  SQLiteSupportData,
  'databases' | 'activeIndex' | 'showInternal' | 'tables' | 'table' | 'loading'
> & { onClear: () => void }) {
  const [exportFile, setExportFile] = useState<{ href: string; name: string } | null>(null);
  const openTable = tables.find((it) => it.name === table);

  // A download has to be a link the page follows itself, since a click cannot wait on the app, so
  // the file is read on hover, as Storage's export is.
  // ponytail: a row written between hover and click is left out of the file.
  async function buildExport(format: SQLiteExportFormat) {
    if (!openTable) return;
    const { db } = await sqliteStore.openActive();
    if (!db) return;
    const { text, error } = await exportSQLiteTable(db, openTable, format);
    if (error) return;
    const type = format === 'csv' ? 'text/csv' : 'application/json';
    setExportFile({
      href: `data:${type};charset=utf-8,${encodeURIComponent(text)}`,
      name: sqliteExportFileName(openTable.name, format),
    });
  }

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
      <Checkbox
        label="Internal tables"
        title="List SQLite's own sqlite_ tables too"
        checked={showInternal}
        onChange={() => sqliteStore.toggleInternal()}
      />
      <span className="axonpack-net-spacer" />
      {loading && <span className="axonpack-sto-read">Loading…</span>}
      <button
        className="axonpack-sto-text-button"
        title="Read the tables again"
        onClick={() => sqliteStore.loadTables()}>
        <span className="axonpack-material" data-material="refresh" />
        Refresh
      </button>
      {openTable && (
        <>
          <span className="axonpack-net-divider" />
          {FORMATS.map((format) => (
            <a
              key={format}
              className="axonpack-sto-text-button axonpack-sqlite-export"
              data-icon="download"
              title={`Download ${openTable.name} as ${format.toUpperCase()}`}
              {...(exportFile?.name.endsWith(`.${format}`)
                ? { href: exportFile.href, download: exportFile.name }
                : {})}
              onMouseEnter={() => buildExport(format)}>
              {format.toUpperCase()}
            </a>
          ))}
          {isSQLiteClearAllowed() && (
            <button
              className="axonpack-net-action"
              data-tone="error"
              title={`Delete every row of ${openTable.name}`}
              onClick={onClear}>
              Clear table
            </button>
          )}
        </>
      )}
    </div>
  );
}
