import { Image, StyleSheet, View } from 'react-native';

import { AXONPACK_LOGO_URI } from '../../constants/logo.const';

export function AxonpackLogo({ size = 18 }: { size?: number }) {
  // The mark runs to the image's edge, so the rounded corners cut it unless it sits inset.
  const inset = Math.round(size * 0.12);
  return (
    <View
      style={[styles.tile, { width: size, height: size, borderRadius: size / 5, padding: inset }]}
      accessibilityLabel="axonpack">
      <Image source={{ uri: AXONPACK_LOGO_URI }} style={styles.logo} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: '#ffffff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#00000014',
  },
  logo: {
    flex: 1,
    alignSelf: 'stretch',
  },
});
