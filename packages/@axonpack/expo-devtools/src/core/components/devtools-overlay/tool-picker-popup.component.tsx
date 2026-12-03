import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { TabEntry } from './devtools-tab-bar.component';
import { TOUCH_TARGET } from '../../constants/metrics.const';
import { makeThemedStyles, useThemeColors } from '../../utils/themed-styles.util';
import { AnchoredBubble, type BubbleAnchor } from '../ui/anchored-bubble.ui';

/** Two columns on a phone held upright, three once there is room for them. */
export function gridColumns(windowWidth: number): number {
  return windowWidth >= 500 ? 3 : 2;
}

/** Every tool in a grid, in a bubble hanging from the header's tool button. */
export function ToolPickerPopup({
  anchor,
  tabs,
  tab,
  badges,
  onSelect,
  onClose,
}: {
  anchor: BubbleAnchor | null;
  tabs: TabEntry[];
  tab: string;
  badges?: Partial<Record<string, number>>;
  onSelect: (tab: string) => void;
  onClose: () => void;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const { width } = useWindowDimensions();
  const cellWidth = `${100 / gridColumns(width)}%` as const;

  return (
    <AnchoredBubble anchor={anchor} width={520} onClose={onClose}>
      <ScrollView contentContainerStyle={styles.grid} keyboardShouldPersistTaps="handled">
        {tabs.map(({ key, label, icon }) => {
          const active = key === tab;
          const badge = badges?.[key];
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                onSelect(key);
                onClose();
              }}
              style={[styles.cell, { width: cellWidth }]}>
              <View style={[styles.cellInner, active && styles.cellActive]}>
                <MaterialIcons
                  name={icon}
                  size={18}
                  color={active ? COLORS.accent : COLORS.textSecondary}
                />
                <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
                  {label}
                </Text>
                {badge ? <Text style={styles.badge}>{badge}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </AnchoredBubble>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    padding: 3,
  },
  cellInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TOUCH_TARGET.min,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cellActive: {
    borderColor: COLORS.accent,
  },
  label: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  labelActive: {
    color: COLORS.accent,
  },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    backgroundColor: COLORS.error,
    borderRadius: 8,
    minWidth: 16,
    textAlign: 'center',
    paddingHorizontal: 5,
    paddingVertical: 1,
    overflow: 'hidden',
  },
}));
