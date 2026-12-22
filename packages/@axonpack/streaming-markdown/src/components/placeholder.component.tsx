import { ActivityIndicator, Text, View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';

/** Stands in for a block that `holdUntilDone` keeps back until it is complete. */
export function Placeholder({
  label,
  env,
  style,
}: {
  label: string;
  env: RenderEnv;
  style: unknown;
}) {
  const { s } = env;
  return (
    <View style={[s.placeholder, style as object]} accessible accessibilityLabel={label}>
      <ActivityIndicator size="small" color={env.palette.muted} />
      <Text {...env.textProps} style={s.placeholderText}>
        {label}
      </Text>
    </View>
  );
}
