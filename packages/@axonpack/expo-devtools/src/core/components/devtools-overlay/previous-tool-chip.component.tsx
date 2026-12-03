import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, Text } from 'react-native';

import type { TabEntry } from './devtools-tab-bar.component';
import { TOUCH_TARGET } from '../../constants/metrics.const';
import { makeThemedStyles, useThemeColors } from '../../utils/themed-styles.util';

/** The tool open before this one, after the open tool's button: tap it to go back. */
export function PreviousToolChip({ tool, onPress }: { tool: TabEntry; onPress: () => void }) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${tool.label}`}
      style={styles.chip}>
      <MaterialIcons name="chevron-left" size={16} color={COLORS.toolbarText} />
      {/* <MaterialIcons name={tool.icon} size={14} color={COLORS.toolbarText} /> */}
      <Text style={styles.label}>{tool.label}</Text>
    </Pressable>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: TOUCH_TARGET.dense,
    paddingRight: 6,
    borderRadius: 9,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.toolbarText,
  },
}));
