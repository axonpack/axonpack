import { Text } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';

interface InlineProps {
  nodes: InlineNode[];
  env: RenderEnv;
}

// Plain text carries no style of its own: it inherits size and colour from the block's Text, so a
// heading's text stays heading-sized.
export function Inline({ nodes, env }: InlineProps) {
  const { s } = env;
  return (
    <>
      {nodes.map((n) => {
        switch (n.type) {
          case 'text':
            return n.value;
          case 'strong':
            return (
              <Text key={n.key} style={s.strong}>
                <Inline nodes={n.children} env={env} />
              </Text>
            );
          case 'em':
            return (
              <Text key={n.key} style={s.em}>
                <Inline nodes={n.children} env={env} />
              </Text>
            );
          case 'strike':
            return (
              <Text key={n.key} style={s.strike}>
                <Inline nodes={n.children} env={env} />
              </Text>
            );
          case 'code':
            return (
              <Text key={n.key} style={s.codeInline}>
                {n.value}
              </Text>
            );
          case 'link':
            return (
              <Text
                key={n.key}
                style={s.link}
                accessibilityRole="link"
                onPress={() => env.openLink(n.href)}>
                <Inline nodes={n.children} env={env} />
              </Text>
            );
          case 'break':
            return '\n';
        }
      })}
    </>
  );
}
