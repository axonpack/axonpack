import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { InfoBadge } from '../../../core/components/ui/info-badge.ui';
import { TOUCH_TARGET } from '../../../core/constants/metrics.const';
import { MONOSPACE } from '../../../core/constants/typography.const';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import {
  SQLITE_MAX_RENDERED_ROWS,
  type SQLiteColumn,
  type SQLiteResult,
  type SQLiteRow,
} from '../services/query-sqlite.service';
import { formatCell, isBlob } from '../utils/format-cell.util';

/** Columns share the width while each stays at least this wide; past that the grid scrolls sideways. */
const MIN_COLUMN_WIDTH = 120;

/** A column as the header draws it. A typed query's columns have only a name. */
export type GridColumn = Pick<SQLiteColumn, 'name'> & Partial<SQLiteColumn>;

function typeLabel({ type, notNull }: GridColumn) {
  return [type, notNull && 'NOT NULL'].filter(Boolean).join(' ');
}

export function ResultGrid({
  result,
  columns,
  onPressRow,
}: {
  result: SQLiteResult;
  columns: GridColumn[];
  onPressRow: (row: SQLiteRow) => void;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  // Every column gets the same set width, header and cells alike, so they always line up. Flex
  // widths drifted apart once the columns no longer fit and the grid scrolled.
  const [gridWidth, setGridWidth] = useState(0);

  if (result.error) {
    return (
      <Text style={styles.error} selectable>
        {result.error}
      </Text>
    );
  }

  const rows = result.rows.slice(0, SQLITE_MAX_RENDERED_ROWS);
  const width = Math.max(MIN_COLUMN_WIDTH, gridWidth / Math.max(columns.length, 1));
  const cell = [styles.cell, { width }];

  return (
    <ScrollView
      horizontal
      style={styles.grid}
      onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
      <View>
        <View style={[styles.row, styles.headerRow]}>
          {columns.map((column) => (
            <View key={column.name} style={cell}>
              <View style={styles.headerName}>
                {column.primaryKey && (
                  <MaterialIcons name="vpn-key" size={11} color={COLORS.keyAccent} />
                )}
                <Text style={styles.headerText} numberOfLines={1}>
                  {column.name}
                </Text>
              </View>
              {!!column.type && (
                <Text style={styles.typeText} numberOfLines={1}>
                  {typeLabel(column)}
                </Text>
              )}
            </View>
          ))}
        </View>
        <ScrollView style={styles.body}>
          {rows.length === 0 && <Text style={styles.empty}>No rows</Text>}
          {rows.map((row, index) => (
            <TouchableOpacity key={index} style={styles.row} onPress={() => onPressRow(row)}>
              {columns.map(({ name }) => {
                const value = row[name];
                return (
                  <View key={name} style={cell}>
                    {isBlob(value) ? (
                      <View style={styles.badge}>
                        <InfoBadge label={formatCell(value)} />
                      </View>
                    ) : (
                      <Text
                        style={[styles.cellText, value == null && styles.nullText]}
                        numberOfLines={1}>
                        {formatCell(value)}
                      </Text>
                    )}
                  </View>
                );
              })}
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
  body: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    minHeight: TOUCH_TARGET.min,
    backgroundColor: COLORS.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  headerRow: {
    minHeight: TOUCH_TARGET.row,
    backgroundColor: COLORS.surface,
  },
  cell: {
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  headerName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  typeText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  cellText: {
    fontSize: 12,
    fontFamily: MONOSPACE,
    color: COLORS.textPrimary,
  },
  nullText: {
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  badge: {
    alignItems: 'flex-start',
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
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
