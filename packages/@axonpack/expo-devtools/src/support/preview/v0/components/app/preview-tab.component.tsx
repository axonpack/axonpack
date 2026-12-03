import type { PreviewList } from '@axonpack/preview';
import { StyleSheet } from 'react-native';

import { InsetPadding } from '../../../../../core/components/ui/inset-padding.ui';
import { themeStore, useThemeStore } from '../../../../../core/stores/theme.store';

/** The Preview tab in the on-device panel: preview's own list, in the panel's colours. */
export function PreviewTab({ List }: { List: typeof PreviewList }) {
  const palette = useThemeStore(themeStore.getPalette);
  return (
    <List
      theme={palette}
      style={styles.list}
      // The list's own end padding is room for a floating tab bar, which the panel doesn't have.
      contentContainerStyle={styles.content}
      ListFooterComponent=<InsetPadding edge="bottom" />
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { paddingBottom: 16 },
});
