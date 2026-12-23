import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { TOUCH_TARGET } from '../../../core/constants/metrics.const';
import { formatSize } from '../../../core/utils/format-bytes.util';
import { makeThemedStyles, useThemeColors } from '../../../core/utils/themed-styles.util';
import { statFile, type ExpoFileSystemLike } from '../services/read-file-system.service';
import type { FileSystemEntry } from '../utils/file-entries.util';

function FileRowBase({
  fs,
  entry,
  onPress,
  onLongPress,
}: {
  fs: ExpoFileSystemLike;
  entry: FileSystemEntry;
  onPress: (entry: FileSystemEntry) => void;
  onLongPress: (entry: FileSystemEntry) => void;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();

  // Read per row rather than with the listing, so a folder of thousands costs one page of reads.
  const detail = useMemo(() => {
    if (entry.isDirectory) return null;
    const stat = statFile(fs, entry.uri);
    if (!stat) return null;
    const date = stat.modified === null ? '' : ` · ${new Date(stat.modified).toLocaleString()}`;
    return `${formatSize(stat.size ?? undefined)}${date}`;
  }, [fs, entry]);

  return (
    <TouchableOpacity
      onPress={() => onPress(entry)}
      onLongPress={() => onLongPress(entry)}
      style={styles.row}>
      <MaterialIcons
        name={entry.isDirectory ? 'folder' : 'insert-drive-file'}
        size={18}
        color={entry.isDirectory ? COLORS.accent : COLORS.textSecondary}
      />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {entry.name}
        </Text>
        {detail !== null && (
          <Text style={styles.detail} numberOfLines={1}>
            {detail}
          </Text>
        )}
      </View>
      {entry.isDirectory && (
        <MaterialIcons name="chevron-right" size={18} color={COLORS.textSecondary} />
      )}
    </TouchableOpacity>
  );
}

export const FileRow = memo(FileRowBase);

const useStyles = makeThemedStyles((COLORS) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: TOUCH_TARGET.min,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  detail: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
}));
