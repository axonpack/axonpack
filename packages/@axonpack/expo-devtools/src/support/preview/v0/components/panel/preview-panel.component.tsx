import type { PreviewList } from '@axonpack/preview';
import { StyleSheet } from 'react-native';

import { themeStore, useThemeStore } from '../../../../../core/stores/theme.store';

/**
 * The Preview panel in React Native DevTools: the same list, not virtualized, since a FlatList there
 * draws its first rows and stops. Preview's Add a host field is uncontrolled for the same reason a
 * controlled `TextInput` throws when typed into in a DevTools tab.
 */
export function PreviewPanel({ List }: { List: typeof PreviewList }) {
  const palette = useThemeStore(themeStore.getPalette);
  return (
    <List
      theme={palette}
      virtualized={false}
      style={styles.list}
      contentContainerStyle={styles.content}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { paddingBottom: 16 },
});
