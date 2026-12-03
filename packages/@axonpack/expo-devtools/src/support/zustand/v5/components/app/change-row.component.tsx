import { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { HighlightedText } from '../../../../../core/components/ui/highlighted-text.ui';
import { MONOSPACE } from '../../../../../core/constants/typography.const';
import { findMatches, type Matcher } from '../../../../../core/utils/text-search.util';
import { makeThemedStyles } from '../../../../../core/utils/themed-styles.util';
import type { ZustandChangeEntry } from '../../stores/zustand.store';
import { formatChangedPaths, formatClockTime } from '../../utils/format-zustand.util';

function ChangeRowComponent({
  entry,
  matcher,
  onPress,
}: {
  entry: ZustandChangeEntry;
  matcher: Matcher | null;
  onPress: (entry: ZustandChangeEntry) => void;
}) {
  const styles = useStyles();
  const changed = formatChangedPaths(entry);

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(entry)}>
      <View style={styles.topRow}>
        <HighlightedText
          text={entry.store}
          ranges={findMatches(entry.store, matcher)}
          style={styles.store}
          numberOfLines={1}
        />
        <Text style={styles.time}>{formatClockTime(entry.timestamp)}</Text>
      </View>
      {changed.length > 0 ? (
        <HighlightedText
          text={changed}
          ranges={findMatches(changed, matcher)}
          style={styles.paths}
          numberOfLines={1}
        />
      ) : (
        <Text style={styles.paths}>no change</Text>
      )}
    </TouchableOpacity>
  );
}

export const ChangeRow = memo(ChangeRowComponent);

const useStyles = makeThemedStyles((COLORS) => ({
  row: {
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  store: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  time: {
    flex: 1,
    fontFamily: MONOSPACE,
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'right',
  },
  paths: {
    fontFamily: MONOSPACE,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
}));
