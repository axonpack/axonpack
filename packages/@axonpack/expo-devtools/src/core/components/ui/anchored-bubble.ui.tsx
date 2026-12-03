import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeThemedStyles } from '../../utils/themed-styles.util';

export type BubbleAnchor = { x: number; y: number; width: number; height: number };

const EDGE_MARGIN = 8;
const ARROW_SIZE = 12;

/**
 * A bubble hanging under `anchor` (a view's place in the window), its arrow pointing at the anchor's
 * middle. `null` hides it, and a tap outside it calls `onClose`. It stops at the bottom of the screen,
 * so long content goes in a `ScrollView`.
 */
export function AnchoredBubble({
  anchor,
  width,
  onClose,
  children,
}: {
  anchor: BubbleAnchor | null;
  width: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const styles = useStyles();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (!anchor) return null;

  const bubbleWidth = Math.min(window.width - EDGE_MARGIN * 2, width);
  const left = Math.max(
    EDGE_MARGIN,
    Math.min(
      anchor.x + anchor.width / 2 - bubbleWidth / 2,
      anchor.x,
      window.width - bubbleWidth - EDGE_MARGIN
    )
  );
  const top = anchor.y + anchor.height + ARROW_SIZE / 2;
  const maxHeight = Math.max(88, window.height - top - insets.bottom - EDGE_MARGIN);
  // Kept off the bubble's rounded corners.
  const arrowLeft = Math.max(
    16,
    Math.min(anchor.x + anchor.width / 2 - left - ARROW_SIZE / 2, bubbleWidth - 16 - ARROW_SIZE)
  );

  return (
    <Modal transparent statusBarTranslucent visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <View
          style={[styles.bubble, { left, top, width: bubbleWidth, maxHeight }]}
          // A tap on the bubble itself stays in it rather than closing it.
          onStartShouldSetResponder={() => true}>
          <View style={[styles.arrow, { left: arrowLeft }]} />
          {children}
        </View>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  bubble: {
    position: 'absolute',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  arrow: {
    position: 'absolute',
    top: -ARROW_SIZE / 2,
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    backgroundColor: COLORS.background,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    transform: [{ rotate: '45deg' }],
  },
}));
