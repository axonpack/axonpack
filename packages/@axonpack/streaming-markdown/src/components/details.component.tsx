import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';
import { inlineText } from '../utils/inline-text.util';
import { Inline } from './inline.component';

interface DetailsProps {
  summary: InlineNode[];
  expanded: boolean;
  env: RenderEnv;
  style: unknown;
  children: ReactNode;
}

/** `<details>`: the summary is a button that shows and hides what is inside. */
export function Details({ summary, expanded, env, style, children }: DetailsProps) {
  const { s } = env;
  const [open, setOpen] = useState(expanded);
  return (
    <View style={style as object}>
      <Pressable
        accessibilityRole="button"
        // The label leaves out the arrow, which a screen reader would read as a shape.
        accessibilityLabel={summary.length ? inlineText(summary) : 'Details'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}>
        <Text {...env.textProps} style={[s.text, s.detailsSummary]}>
          {open ? '\u25be ' : '\u25b8 '}
          {summary.length ? <Inline nodes={summary} env={env} /> : 'Details'}
        </Text>
      </Pressable>
      {open ? <View style={s.detailsBody}>{children}</View> : null}
    </View>
  );
}
