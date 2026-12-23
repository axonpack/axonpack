import { ScrollView, Text, View } from 'react-native';

import { useDetailStyles } from '../../../../../core/components/detail-sheet.styles';
import { JsonTree } from '../../../../../core/components/json-tree';
import { BottomSheet } from '../../../../../core/components/ui/bottom-sheet.ui';
import { CopyIconButton } from '../../../../../core/components/ui/copy-icon-button.ui';
import { IconButton } from '../../../../../core/components/ui/icon-button.ui';
import { makeThemedStyles, useThemeColors } from '../../../../../core/utils/themed-styles.util';
import type { SQLiteRow } from '../../services/query-sqlite.service';
import { cellJson, formatCell } from '../../utils/format-cell.util';
import { shareSQLiteText } from '../../utils/share-sqlite.util';
import { sqliteRowJson } from '../../utils/sqlite-json.util';

/**
 * One tapped row in full: each column with its whole value, JSON drawn as the Storage tab's tree.
 * The header copies or shares the row as JSON, with BLOBs as their length and redacted values kept so.
 */
export function RowSheet({
  row,
  columns,
  onClose,
}: {
  row: SQLiteRow | null;
  columns: string[];
  onClose: () => void;
}) {
  const styles = useDetailStyles();
  const ownStyles = useStyles();
  const COLORS = useThemeColors();
  const json = row ? sqliteRowJson(row) : '';
  return (
    <BottomSheet
      visible={row !== null}
      onClose={onClose}
      headerContent={
        <View style={styles.toolbar}>
          <Text style={styles.toolbarNote}>Row as JSON</Text>
          <CopyIconButton value={json} />
          <IconButton
            name="ios-share"
            color={COLORS.textSecondary}
            onPress={() => shareSQLiteText('row.json', json, 'application/json')}
            label="Share row"
          />
        </View>
      }>
      <ScrollView contentContainerStyle={ownStyles.content}>
        {row &&
          columns.map((column) => {
            const text = formatCell(row[column]);
            const tree = cellJson(row[column]);
            return (
              <View key={column} style={styles.section}>
                <View style={styles.toolbar}>
                  <Text style={[styles.infoLabel, ownStyles.columnName]}>{column}</Text>
                  <CopyIconButton value={text} />
                </View>
                {tree ? (
                  <JsonTree value={tree} />
                ) : (
                  <Text style={styles.monospace} selectable>
                    {text}
                  </Text>
                )}
              </View>
            );
          })}
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeThemedStyles(() => ({
  // The padding of Storage's detail sheet, with room between one value and the next column.
  content: {
    padding: 12,
    paddingBottom: 24,
    gap: 16,
  },
  // Takes the row's slack so the copy button stays on the right.
  columnName: {
    flex: 1,
  },
}));
