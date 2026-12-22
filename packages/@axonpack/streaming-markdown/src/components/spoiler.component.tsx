import { useState, type ReactNode } from 'react';
import { Text } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';

/** `||text||`: covered by a bar until it is tapped. Takes its text as children, so it doesn't import `Inline` back. */
export function Spoiler({ env, children }: { env: RenderEnv; children: ReactNode }) {
  const [shown, setShown] = useState(false);
  return (
    <Text
      accessibilityRole="button"
      accessibilityLabel={shown ? undefined : 'Spoiler, tap to show'}
      onPress={() => setShown((v) => !v)}
      style={shown ? env.s.spoilerShown : env.s.spoiler}>
      {children}
    </Text>
  );
}
