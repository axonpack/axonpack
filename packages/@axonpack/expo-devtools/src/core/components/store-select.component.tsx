import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState } from 'react';
import { type HostInstance, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { ContextMenu, type ContextMenuItem } from './ui/context-menu.ui';
import { HIT_SLOP, TOUCH_TARGET } from '../constants/metrics.const';
import { makeThemedStyles, useThemeColors } from '../utils/themed-styles.util';

const DROPDOWN_GAP = 4;
const ALL = 'All stores';

/**
 * Which state store a support's tab shows: each by name in the order they were registered, then
 * "All stores" last with a warning, since drawing every store at once is heavier and can be slow
 * with many or large stores. `null` is all of them.
 * Hidden with fewer than two stores, where there is nothing to pick. A `ContextMenu` with a `✓`
 * on the active row, the way the Storage tab's store dropdown does it.
 */
export function StoreSelect({
  names,
  picked,
  onChange,
}: {
  names: string[];
  picked: string | null;
  onChange: (name: string | null) => void;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const buttonRef = useRef<HostInstance>(null);

  if (names.length < 2) return null;

  const items: ContextMenuItem[] = names.map((name) => ({
    label: name === picked ? `✓ ${name}` : name,
    onPress: () => onChange(name),
  }));
  items.push({
    label: `${picked === null ? '✓ ' : ''}${ALL} (can be slow)`,
    onPress: () => onChange(null),
    icon: <MaterialIcons name="warning-amber" size={16} color={COLORS.warning} />,
  });

  function openMenu() {
    buttonRef.current?.measureInWindow((x, y, _width, height) => {
      setAnchor({ x, y: y + height + DROPDOWN_GAP });
    });
  }

  return (
    <>
      <TouchableOpacity
        ref={buttonRef}
        onPress={openMenu}
        hitSlop={HIT_SLOP.default}
        accessibilityLabel="Choose a store"
        style={styles.button}>
        {picked === null && <MaterialIcons name="warning-amber" size={14} color={COLORS.warning} />}
        <Text style={styles.label} numberOfLines={1}>
          {picked ?? ALL}
        </Text>
        <MaterialIcons name="arrow-drop-down" size={18} color={COLORS.textSecondary} />
      </TouchableOpacity>
      <ContextMenu anchor={anchor} items={items} onClose={() => setAnchor(null)} />
    </>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    maxWidth: 170,
    minHeight: TOUCH_TARGET.dense,
    paddingLeft: 8,
    paddingRight: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    borderRadius: 6,
  },
  label: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
}));
