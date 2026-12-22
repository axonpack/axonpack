import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import { ResultGrid, type GridColumn } from './result-grid.component';
import { RowSheet } from './row-sheet.component';
import { DevtoolsToolbar } from '../../../core/components/devtools-toolbar.component';
import { ContextMenu, type ContextMenuItem } from '../../../core/components/ui/context-menu.ui';
import { DropdownSelect } from '../../../core/components/ui/dropdown-select.ui';
import { IconButton } from '../../../core/components/ui/icon-button.ui';
import { TextArea } from '../../../core/components/ui/text-area.ui';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import { isSQLiteClearAllowed } from '../services/clear-sqlite-table.service';
import {
  exportSQLiteTable,
  sqliteExportFileName,
  type SQLiteExportFormat,
} from '../services/export-sqlite-table.service';
import { SQLITE_PAGE_SIZE, type SQLiteRow } from '../services/query-sqlite.service';
import { sqliteStore, useSQLiteStore } from '../stores/sqlite.store';
import { shareSQLiteText } from '../utils/share-sqlite.util';

/** The table picker's entry for a typed query's result, so it never names a table it isn't showing. */
const QUERY_RESULT_ID = '\0query';

const MIME_TYPES: Record<SQLiteExportFormat, string> = {
  csv: 'text/csv',
  json: 'application/json',
};

export function SQLiteView() {
  const styles = useStyles();
  const COLORS = useThemeColors();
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

  // Read on open, not at start, like the Storage tab: a database nobody looks at is never queried.
  useEffect(() => {
    sqliteStore.loadTables();
  }, []);

  const [openRow, setOpenRow] = useState<SQLiteRow | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ x: number; y: number } | null>(null);

  const db = databases[activeIndex];
  const openTable = tables.find((it) => it.name === table);
  // A table's columns come from its schema, so an empty table still shows its header.
  const columns: GridColumn[] =
    openTable?.columns ?? (result?.columns ?? []).map((name) => ({ name }));
  const lastPage = Math.max(0, Math.ceil(total / SQLITE_PAGE_SIZE) - 1);
  const firstRow = page * SQLITE_PAGE_SIZE;

  const tableOptions = [
    ...(table === null && result ? [{ id: QUERY_RESULT_ID, label: 'Query result' }] : []),
    ...tables.map(({ name }) => ({ id: name, label: name })),
  ];

  async function exportAs(format: SQLiteExportFormat) {
    if (!db || !openTable) return;
    const { text, error } = await exportSQLiteTable(db.db, openTable, format);
    if (error) Alert.alert('Could not export', error);
    else shareSQLiteText(sqliteExportFileName(openTable.name, format), text, MIME_TYPES[format]);
  }

  const confirmClear = () => {
    if (!db || table === null) return;
    Alert.alert('Clear table?', `Every row of "${table}" in ${db.name} will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          const error = await sqliteStore.clearTable();
          if (error) Alert.alert('Could not clear', error);
        },
      },
    ]);
  };

  const menuItems: ContextMenuItem[] = [
    { label: 'Export as CSV', onPress: () => exportAs('csv') },
    { label: 'Export as JSON', onPress: () => exportAs('json') },
    ...(isSQLiteClearAllowed()
      ? [{ label: 'Clear table', onPress: confirmClear, destructive: true }]
      : []),
  ];

  return (
    <View style={styles.container}>
      <DevtoolsToolbar
        leading={
          <>
            {databases.length > 1 ? (
              <DropdownSelect
                icon="storage"
                accessibilityLabel="Choose a database"
                options={databases.map(({ name }, index) => ({ id: String(index), label: name }))}
                activeId={String(activeIndex)}
                onChange={(id) => sqliteStore.selectDatabase(Number(id))}
              />
            ) : (
              <Text style={styles.title} numberOfLines={1}>
                {db?.name}
              </Text>
            )}
            {tableOptions.length > 1 ? (
              <DropdownSelect
                icon="table-chart"
                accessibilityLabel="Choose a table"
                options={tableOptions}
                activeId={table ?? QUERY_RESULT_ID}
                onChange={(id) => id !== QUERY_RESULT_ID && sqliteStore.openTable(id)}
              />
            ) : (
              <Text style={styles.title} numberOfLines={1}>
                {tableOptions[0]?.label}
              </Text>
            )}
          </>
        }
        trailing={
          <View style={styles.trailing}>
            {loading && <ActivityIndicator size="small" color={COLORS.accent} />}
            <IconButton
              name="refresh"
              color={COLORS.textSecondary}
              onPress={() => sqliteStore.loadTables()}
              label="Refresh"
            />
            <IconButton
              name={showInternal ? 'visibility' : 'visibility-off'}
              color={showInternal ? COLORS.accent : COLORS.textSecondary}
              active={showInternal}
              onPress={() => sqliteStore.toggleInternal()}
              label="SQLite's own tables"
            />
            {openTable && (
              <IconButton
                name="more-vert"
                color={COLORS.textSecondary}
                onPress={(event) =>
                  setMenuAnchor({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })
                }
                label="Export or clear"
              />
            )}
          </View>
        }
      />

      <View style={styles.queryRow}>
        <View style={styles.queryInput}>
          <TextArea
            value={query}
            onChangeText={sqliteStore.setQuery}
            placeholder="SELECT * FROM ..."
            minHeight={44}
            bordered
            style={styles.queryText}
          />
        </View>
        {query.length > 0 && (
          <IconButton
            name="close"
            color={COLORS.textSecondary}
            onPress={() => sqliteStore.setQuery('')}
            label="Clear query"
          />
        )}
        <IconButton
          name="play-arrow"
          color={COLORS.accent}
          onPress={() => sqliteStore.runQuery()}
          label="Run query"
        />
      </View>

      {openTable ? (
        <View style={styles.metaRow}>
          <IconButton
            name="chevron-left"
            color={COLORS.textSecondary}
            onPress={() => page > 0 && sqliteStore.setPage(page - 1)}
            label="Previous page"
            dense
          />
          <Text style={styles.meta}>
            {total === 0
              ? '0 rows'
              : `${firstRow + 1} to ${Math.min(firstRow + SQLITE_PAGE_SIZE, total)} of ${total}`}
          </Text>
          <IconButton
            name="chevron-right"
            color={COLORS.textSecondary}
            onPress={() => page < lastPage && sqliteStore.setPage(page + 1)}
            label="Next page"
            dense
          />
        </View>
      ) : (
        result &&
        !result.error && (
          <View style={styles.metaRow}>
            <Text style={styles.meta}>
              {result.rows.length} {result.rows.length === 1 ? 'row' : 'rows'}
            </Text>
          </View>
        )
      )}

      {result && <ResultGrid result={result} columns={columns} onPressRow={setOpenRow} />}
      <RowSheet
        row={openRow}
        columns={columns.map(({ name }) => name)}
        onClose={() => setOpenRow(null)}
      />
      <ContextMenu anchor={menuAnchor} items={menuItems} onClose={() => setMenuAnchor(null)} />
    </View>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  title: {
    flexShrink: 1,
    paddingHorizontal: 4,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  queryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  queryInput: {
    flex: 1,
  },
  // Grows with the query, so a long one is read from its start, and scrolls only past six lines.
  // `flex: 1` pinned it to the box's minimum height and scrolled a two-line query to its end.
  queryText: {
    flex: 0,
    maxHeight: 96,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  meta: {
    flexShrink: 1,
    fontSize: 11,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
}));
