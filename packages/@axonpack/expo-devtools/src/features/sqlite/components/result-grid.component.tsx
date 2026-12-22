import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { MONOSPACE } from '../../../core/constants/typography.const';
import { makeThemedStyles } from '../../../core/utils/themed-styles.util';
import type { SQLiteResult, SQLiteRow } from '../services/query-sqlite.service';
import { formatCell } from '../utils/format-cell.util';

/** Columns share the width while each stays at least this wide; past that the grid scrolls sideways. */
const MIN_COLUMN_WIDTH = 120;

/**
 * A query result is already all in memory by the time it gets here, but drawing it is what costs.
 * A table is paged in the store; this only guards a typed `SELECT *` on a big one.
 */
const MAX_RENDERED_ROWS = 500;

export function ResultGrid({
  result,
  columns,
  onPressRow,
}: {
  result: SQLiteResult;
  columns: string[];
  onPressRow: (row: SQLiteRow) => void;
}) {
  const styles = useStyles();

  if (result.error) {
    return (
      <Text style={styles.error} selectable>
        {result.error}
      </Text>
    );
  }

  const rows = result.rows.slice(0, MAX_RENDERED_ROWS);

  return (
    <ScrollView horizontal style={styles.grid} contentContainerStyle={styles.gridContent}>
      <View style={styles.table}>
        <View style={[styles.row, styles.headerRow]}>
          {columns.map((column) => (
            <Text key={column} style={[styles.cell, styles.headerCell]} numberOfLines={1}>
              {column}
            </Text>
          ))}
        </View>
        <ScrollView style={styles.body}>
          {rows.length === 0 && <Text style={styles.empty}>No rows</Text>}
          {rows.map((row, index) => (
            <TouchableOpacity key={index} style={styles.row} onPress={() => onPressRow(row)}>
              {columns.map((column) => (
                <Text
                  key={column}
                  style={[styles.cell, row[column] == null && styles.nullCell]}
                  numberOfLines={1}>
                  {formatCell(row[column])}
                </Text>
              ))}
            </TouchableOpacity>
          ))}
          {result.rows.length > rows.length && (
            <Text style={styles.empty}>
              Showing {rows.length} of {result.rows.length} rows. Add a LIMIT to see the rest.
            </Text>
          )}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  grid: {
    flex: 1,
  },
  // Fills the panel when the columns fit; wider than it when they don't, which is what scrolls.
  gridContent: {
    minWidth: '100%',
    flexGrow: 1,
  },
  table: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  headerRow: {
    backgroundColor: COLORS.surface,
  },
  cell: {
    flex: 1,
    minWidth: MIN_COLUMN_WIDTH,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    fontFamily: MONOSPACE,
    color: COLORS.textPrimary,
  },
  headerCell: {
    fontWeight: '700',
  },
  nullCell: {
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  empty: {
    padding: 12,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  error: {
    margin: 12,
    padding: 10,
    fontSize: 12,
    fontFamily: MONOSPACE,
    color: COLORS.error,
    backgroundColor: COLORS.errorSurface,
    borderRadius: 6,
  },
}));
