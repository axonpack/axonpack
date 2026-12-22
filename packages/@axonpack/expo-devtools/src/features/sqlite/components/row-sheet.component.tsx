import { ScrollView, Text, View } from 'react-native';

import { useDetailStyles } from '../../storage/components/detail-panel/shared.styles';
import { isTreeValue, parseStoredJson } from '../../storage/utils/classify-value.util';
import { JsonTree } from '../../../core/components/json-tree';
import { BottomSheet } from '../../../core/components/ui/bottom-sheet.ui';
import { CopyIconButton } from '../../../core/components/ui/copy-icon-button.ui';
import { formatCell } from '../utils/format-cell.util';
import type { SQLiteRow } from '../services/query-sqlite.service';

/** One tapped row in full: each column with its whole value, JSON drawn as the Storage tab's tree. */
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
  return (
    <BottomSheet visible={row !== null} onClose={onClose}>
      <ScrollView>
        {row &&
          columns.map((column) => {
            const text = formatCell(row[column]);
            const parsed = typeof row[column] === 'string' ? parseStoredJson(text) : null;
            return (
              <View key={column} style={styles.section}>
                <View style={styles.toolbar}>
                  <Text style={styles.infoLabel}>{column}</Text>
                  <View style={{ flex: 1 }} />
                  <CopyIconButton value={text} />
                </View>
                {isTreeValue(parsed) ? (
                  <JsonTree value={parsed!} />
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
