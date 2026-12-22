import { useState } from 'react';
import { Text } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';
import { Inline } from './inline.component';

/** `||text||`: covered by a bar until it is tapped. */
export function Spoiler({ nodes, env }: { nodes: InlineNode[]; env: RenderEnv }) {
  const [shown, setShown] = useState(false);
  return (
    <Text
      accessibilityRole="button"
      accessibilityLabel={shown ? undefined : 'Spoiler, tap to show'}
      onPress={() => setShown((v) => !v)}
      style={shown ? env.s.spoilerShown : env.s.spoiler}>
      <Inline nodes={nodes} env={env} />
    </Text>
  );
}
