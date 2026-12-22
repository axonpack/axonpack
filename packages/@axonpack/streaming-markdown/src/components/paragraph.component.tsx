import { Fragment } from 'react';
import { Text, View } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';
import { MarkdownImage } from './image.component';
import { Inline } from './inline.component';
import { selectableWith } from '../utils/selectable.util';

interface ParagraphProps {
  nodes: InlineNode[];
  env: RenderEnv;
  style: unknown;
  cursor: boolean;
}

/**
 * Text runs go in one `Text`. An image can't sit in a `Text` at its own size, so a paragraph with
 * images is split: each run of text is a `Text`, each image a block of its own between them.
 */
export function Paragraph({ nodes, env, style, cursor }: ParagraphProps) {
  const { s } = env;
  const text = (run: InlineNode[], last: boolean) => (
    <Text {...env.textProps} selectable={selectableWith(run, env)} style={style as object}>
      <Inline nodes={run} env={env} />
      {last && cursor ? <Text style={s.cursor}> ▋</Text> : null}
    </Text>
  );
  if (!nodes.some((n) => n.type === 'image')) return text(nodes, true);

  const parts: (InlineNode | InlineNode[])[] = [];
  for (const n of nodes) {
    const prev = parts[parts.length - 1];
    if (n.type === 'image') parts.push(n);
    else if (Array.isArray(prev)) prev.push(n);
    // A run that starts after an image drops its leading space.
    else parts.push([prev && n.type === 'text' ? { ...n, value: n.value.trimStart() } : n]);
  }
  return (
    <View>
      {parts.map((p, i) =>
        Array.isArray(p) ? (
          // Whitespace between two images is not a line of its own.
          p.every((n) => n.type === 'text' && !n.value.trim()) ? null : (
            <Fragment key={p[0].key}>{text(p, i === parts.length - 1)}</Fragment>
          )
        ) : (
          <MarkdownImage key={p.key} node={p as Extract<InlineNode, { type: 'image' }>} env={env} />
        )
      )}
    </View>
  );
}
