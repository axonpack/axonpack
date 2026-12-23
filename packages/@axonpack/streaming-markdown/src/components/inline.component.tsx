import { Fragment } from 'react';
import { Text } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { NodeRenderer, RenderEnv } from '../types/render-env.type';
import { safeUrl } from '../utils/safe-url.util';
import { scriptText } from '../utils/script-text.util';
import { texText } from '../utils/tex-text.util';
import { Spoiler } from './spoiler.component';

interface InlineProps {
  nodes: InlineNode[];
  env: RenderEnv;
}

// Plain text carries no style of its own: it inherits size and colour from the block's Text, so a
// heading's text stays heading-sized.
export function Inline({ nodes, env }: InlineProps) {
  return (
    <>
      {nodes.map((n) => {
        const custom = env.renderers?.[n.type] as NodeRenderer<InlineNode> | undefined;
        const out = custom?.(n, {
          children: 'children' in n ? <Inline nodes={n.children} env={env} /> : undefined,
          renderDefault: () => draw(n, env),
        });
        return out === undefined ? draw(n, env) : <Fragment key={n.key}>{out}</Fragment>;
      })}
    </>
  );
}

function draw(n: InlineNode, env: RenderEnv) {
  const { s } = env;
  switch (n.type) {
    case 'text':
      return n.value;
    case 'custom': {
      const out = env.plugins?.find((p) => p.name === n.name)?.render?.(n);
      return out === undefined ? n.value : <Fragment key={n.key}>{out}</Fragment>;
    }
    case 'spoiler':
      return (
        <Spoiler key={n.key} env={env}>
          <Inline nodes={n.children} env={env} />
        </Spoiler>
      );
    case 'strong':
    case 'em':
    case 'strike':
    case 'underline':
    case 'mark':
    case 'sup':
    case 'sub':
      // `x^2^` swaps to Unicode `x²` when it can; otherwise the run is drawn smaller.
      if (
        (n.type === 'sup' || n.type === 'sub') &&
        n.children.length === 1 &&
        n.children[0].type === 'text'
      ) {
        const swapped = scriptText(n.children[0].value, n.type);
        if (swapped) return swapped;
      }
      return (
        <Text key={n.key} style={s[n.type]}>
          <Inline nodes={n.children} env={env} />
        </Text>
      );
    // Without a `math` renderer, TeX reads as Unicode text: `x^2` as `x²`.
    case 'math':
      return (
        <Text key={n.key} style={s.math} accessibilityLabel={n.value}>
          {texText(n.value)}
        </Text>
      );
    case 'code':
      return (
        <Text key={n.key} style={s.codeInline}>
          {n.value}
        </Text>
      );
    case 'link':
      // The app's allowUrl turned this one down: keep the words, drop the link.
      if (!safeUrl(n.href, 'link', env.urlRules))
        return <Inline key={n.key} nodes={n.children} env={env} />;
      return (
        <Text
          key={n.key}
          style={s.link}
          accessibilityRole="link"
          onPress={() => env.openLink(n.href)}
          onLongPress={env.onLinkLongPress && (() => env.onLinkLongPress!(n.href))}>
          <Inline nodes={n.children} env={env} />
        </Text>
      );
    case 'fade':
      return (
        <Text key={n.key} style={{ color: n.color }}>
          {n.value}
        </Text>
      );
    case 'break':
      return '\n';
    // Only an image inside a link or a styled run gets here: it can't size itself in a line
    // of text, so its alt text stands in.
    case 'image':
      return n.alt;
    case 'footnoteRef':
      return (
        <Text key={n.key} style={s.footnoteRef} accessibilityLabel={`Footnote ${n.label}`}>
          {`[${n.label}]`}
        </Text>
      );
  }
}
