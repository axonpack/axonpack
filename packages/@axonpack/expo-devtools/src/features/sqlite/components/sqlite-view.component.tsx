import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ResultGrid } from './result-grid.component';
import { RowSheet } from './row-sheet.component';
import { DevtoolsToolbar } from '../../../core/components/devtools-toolbar.component';
import { DropdownSelect } from '../../../core/components/ui/dropdown-select.ui';
import { IconButton } from '../../../core/components/ui/icon-button.ui';
import { TextArea } from '../../../core/components/ui/text-area.ui';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import type { SQLiteRow } from '../services/query-sqlite.service';
import { sqliteStore, useSQLiteStore } from '../stores/sqlite.store';
import { describeColumns, lastPageOf, pageLabel, rowCountLabel } from '../utils/table-summary.util';

export function SQLiteView() {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const { databases, activeIndex, tables, table, page, total, query, result, loading } =
    useSQLiteStore();

  // Read on open, not at start, like the Storage tab: a database nobody looks at is never queried.
  useEffect(() => {
    sqliteStore.loadTables();
  }, []);

  const [openRow, setOpenRow] = useState<SQLiteRow | null>(null);

  const openTable = tables.find((it) => it.name === table);
  // A table's columns come from its schema, so an empty table still shows its header.
  const columns = openTable ? openTable.columns.map((it) => it.name) : (result?.columns ?? []);
  const lastPage = lastPageOf(total);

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
                {databases[activeIndex]?.name}
              </Text>
            )}
            {tables.length > 1 ? (
              <DropdownSelect
                icon="table-chart"
                accessibilityLabel="Choose a table"
                options={tables.map(({ name }) => ({ id: name, label: name }))}
                activeId={table}
                onChange={sqliteStore.openTable}
              />
            ) : (
              <Text style={styles.title} numberOfLines={1}>
                {tables[0]?.name}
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
          />
        </View>
        <IconButton
          name="play-arrow"
          color={COLORS.accent}
          onPress={() => sqliteStore.runQuery()}
          label="Run query"
        />
      </View>

      {openTable ? (
        <>
          <Text style={[styles.meta, styles.schema]} numberOfLines={1}>
            {describeColumns(openTable)}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.spacer} />
            <IconButton
              name="chevron-left"
              color={COLORS.textSecondary}
              onPress={() => page > 0 && sqliteStore.setPage(page - 1)}
              label="Previous page"
              dense
            />
            <Text style={styles.meta}>{pageLabel(page, total)}</Text>
            <IconButton
              name="chevron-right"
              color={COLORS.textSecondary}
              onPress={() => page < lastPage && sqliteStore.setPage(page + 1)}
              label="Next page"
              dense
            />
          </View>
        </>
      ) : (
        result &&
        !result.error && (
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{rowCountLabel(result.rows.length)}</Text>
          </View>
        )
      )}

      {result && <ResultGrid result={result} columns={columns} onPressRow={setOpenRow} />}
      <RowSheet row={openRow} columns={columns} onClose={() => setOpenRow(null)} />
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
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  queryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingBottom: 6,
  },
  queryInput: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  schema: {
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 8,
  },
  spacer: {
    flex: 1,
  },
  meta: {
    flexShrink: 1,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
}));
