import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState, type ComponentProps } from 'react';
import { type HostInstance, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { HIT_SLOP, TOUCH_TARGET } from '../../constants/metrics.const';
import { makeThemedStyles, useThemeColors } from '../../utils/themed-styles.util';
import { ContextMenu, type ContextMenuItem } from './context-menu.ui';

export type DropdownOption = { id: string; label: string; count?: number };

/** Breathing room between the button and the menu it drops. */
const DROPDOWN_GAP = 4;

/**
 * A dropdown for choosing one of several things the tab can look at, such as a store or a query
 * client. A dropdown rather than a chip per option: the chips took a whole row of their own and
 * wrapped to two once an app registered four, while the toolbar already had the width for one
 * control. Built on `ContextMenu` with a `✓` on the active row, the same way the header's theme
 * picker does it.
 */
export function DropdownSelect({
  options,
  activeId,
  onChange,
  icon,
  accessibilityLabel,
}: {
  options: DropdownOption[];
  activeId: string | null;
  onChange: (id: string) => void;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  accessibilityLabel: string;
}) {
  const styles = useStyles();
  const COLORS = useThemeColors();
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const buttonRef = useRef<HostInstance>(null);

  const active = options.find((option) => option.id === activeId) ?? options[0];

  // One option is not a choice, and the tab already names it.
  if (options.length < 2 || active === undefined) return null;

  const items: ContextMenuItem[] = options.map((option) => {
    const label = option.count === undefined ? option.label : `${option.label} (${option.count})`;
    return {
      label: option.id === active.id ? `✓ ${label}` : label,
      onPress: () => onChange(option.id),
    };
  });

  /**
   * Anchored to the button's own frame, not to `pageX`/`pageY`. A dropdown belongs under the control
   * that opened it; measuring from the touch point is right for a 24dp kebab, but this button is wide
   * enough that tapping near its trailing edge would drop the menu well away from it.
   */
  function openMenu() {
    buttonRef.current?.measureInWindow((x, y, _width, buttonHeight) => {
      setAnchor({ x, y: y + buttonHeight + DROPDOWN_GAP });
    });
  }

  return (
    <>
      <TouchableOpacity
        ref={buttonRef}
        onPress={openMenu}
        hitSlop={HIT_SLOP.default}
        accessibilityLabel={accessibilityLabel}
        style={styles.button}>
        <MaterialIcons name={icon} size={14} color={COLORS.textSecondary} />
        <Text style={styles.label} numberOfLines={1}>
          {active.label}
        </Text>
        {active.count !== undefined && <Text style={styles.count}>{active.count}</Text>}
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
    // Shrinks rather than pushing the toolbar's buttons off the row; a long name truncates.
    flexShrink: 1,
    maxWidth: 170,
    minHeight: TOUCH_TARGET.dense,
    paddingHorizontal: 8,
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
  count: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
}));
