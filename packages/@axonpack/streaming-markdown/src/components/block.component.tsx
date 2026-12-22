import { memo } from 'react';
import { Text, View } from 'react-native';

import { CALLOUT_TITLES } from '../constants/theme.const';
import type { BlockNode } from '../types/markdown.type';
import type { NodeRenderer, RenderEnv } from '../types/render-env.type';
import { CodeBlock } from './code-block.component';
import { safeUrl } from '../utils/safe-url.util';
import { selectableWith } from '../utils/selectable.util';
import { texText } from '../utils/tex-text.util';
import { Details } from './details.component';
import { Inline } from './inline.component';
import { Paragraph } from './paragraph.component';
import { Placeholder } from './placeholder.component';
import { Table } from './table.component';
import { TaskCheckbox } from './task-checkbox.component';

interface BlockProps {
  node: BlockNode;
  env: RenderEnv;
  isLast: boolean;
  /** Paragraphs in a list item sit tight against their siblings. */
  inItem?: boolean;
  /** Last child of a list item or quote: the container already adds the gap below it. */
  atEnd?: boolean;
}

export const Block = memo(function Block({
  node,
  env,
  isLast,
  inItem = false,
  atEnd = false,
}: BlockProps) {
  const { s, selectable } = env;

  // `last` says this run of children ends the document, so only its final block gets the cursor.
  const children = (nodes: BlockNode[], tight: boolean, last = isLast) =>
    nodes.map((child, i) => (
      <Block
        key={child.key}
        node={child}
        env={env}
        inItem={tight}
        atEnd={i === nodes.length - 1}
        isLast={last && i === nodes.length - 1}
      />
    ));

  const draw = () => {
    switch (node.type) {
      case 'paragraph':
        return (
          <Paragraph
            nodes={node.children}
            env={env}
            style={[s.text, s.paragraph, inItem && s.tight, atEnd && s.flush]}
            cursor={isLast && env.showCursor}
          />
        );

      case 'heading':
        return (
          <Text
            {...env.textProps}
            selectable={selectableWith(node.children, env)}
            accessibilityRole="header"
            style={[
              s.text,
              [s.heading1, s.heading2, s.heading3, s.heading4, s.heading5, s.heading6][
                node.level - 1
              ],
            ]}>
            <Inline nodes={node.children} env={env} />
          </Text>
        );

      case 'codeBlock':
        if (node.open && env.holdUntilDone?.includes('code'))
          return (
            <Placeholder
              label="Writing code"
              env={env}
              style={[inItem && s.tight, atEnd && s.flush]}
            />
          );
        return (
          <CodeBlock
            lang={node.lang}
            value={node.value}
            open={node.open}
            env={env}
            style={[s.codeBlock, inItem && s.tight, atEnd && s.flush]}
          />
        );

      case 'list':
        return (
          <View style={[s.list, inItem && s.tight, atEnd && s.flush]}>
            {node.items.map((item, idx) => (
              <View key={item.key} style={s.listItem}>
                {item.checked === undefined ? (
                  <Text {...env.textProps} style={s.listMarker}>
                    {node.ordered ? `${node.start + idx}.` : '•'}
                  </Text>
                ) : (
                  <TaskCheckbox checked={item.checked} line={Number(item.key.slice(1))} env={env} />
                )}
                <View style={s.listContent}>
                  {children(item.children, true, isLast && idx === node.items.length - 1)}
                </View>
              </View>
            ))}
          </View>
        );

      case 'blockquote':
        return (
          <View
            style={[
              s.blockquote,
              node.callout && [
                s.callout,
                {
                  borderStartColor: env.palette[node.callout],
                  borderEndColor: env.palette[node.callout],
                },
              ],
              inItem && s.tight,
              atEnd && s.flush,
            ]}>
            {node.callout ? (
              <Text
                {...env.textProps}
                style={[s.calloutTitle, { color: env.palette[node.callout] }]}>
                {CALLOUT_TITLES[node.callout]}
              </Text>
            ) : null}
            {children(node.children, inItem)}
          </View>
        );

      case 'details':
        return (
          <Details
            summary={node.summary}
            expanded={node.expanded}
            env={env}
            style={[s.details, inItem && s.tight, atEnd && s.flush]}>
            {children(node.children, true)}
          </Details>
        );

      case 'component': {
        const Embed = env.components?.[node.name];
        if (!Embed) return null;
        const props: Record<string, string> = {};
        for (const [k, v] of Object.entries(node.attrs)) {
          const url = /^(src|href|poster|uri|url)$/i.test(k);
          const safe = url ? safeUrl(v, 'embed', env.urlRules) : v;
          if (safe !== undefined) props[k] = safe;
        }
        return (
          <Embed {...props}>
            {node.children.length ? children(node.children, true) : undefined}
          </Embed>
        );
      }

      // Without a `mathBlock` renderer, TeX reads as Unicode text on a line of its own.
      case 'mathBlock':
        return (
          <Text
            {...env.textProps}
            selectable={selectable}
            accessibilityLabel={node.value}
            style={[s.text, s.mathBlock, inItem && s.tight, atEnd && s.flush]}>
            {texText(node.value)}
          </Text>
        );

      case 'frontmatter':
        return null;

      case 'rule':
        return <View style={s.rule} />;

      case 'footnote':
        return (
          <View style={[s.footnote, atEnd && s.flush]}>
            <Text {...env.textProps} style={s.footnoteLabel}>
              {node.label}.
            </Text>
            <View style={s.listContent}>{children(node.children, true)}</View>
          </View>
        );

      case 'definitionList':
        return (
          <View style={[s.list, inItem && s.tight, atEnd && s.flush]}>
            {node.items.map((item) => (
              <View key={item.key}>
                <Text {...env.textProps} selectable={selectable} style={[s.text, s.definitionTerm]}>
                  <Inline nodes={item.term} env={env} />
                </Text>
                {item.definitions.map((d, i) => (
                  <Text
                    {...env.textProps}
                    key={i}
                    selectable={selectable}
                    style={[s.text, s.definition]}>
                    <Inline nodes={d} env={env} />
                  </Text>
                ))}
              </View>
            ))}
          </View>
        );

      case 'table':
        // A table grows while it is the last block, and only `streaming` says whether more is coming.
        if (isLast && env.streaming && env.holdUntilDone?.includes('table'))
          return <Placeholder label="Writing a table" env={env} style={atEnd && s.flush} />;
        return <Table node={node} env={env} />;
    }
  };

  const custom = env.renderers?.[node.type] as NodeRenderer<BlockNode> | undefined;
  if (custom) {
    const kids =
      node.type === 'paragraph' || node.type === 'heading' ? (
        <Inline nodes={node.children} env={env} />
      ) : 'children' in node ? (
        children(node.children, inItem)
      ) : undefined;
    const out = custom(node, { children: kids, renderDefault: draw });
    if (out !== undefined) return <>{out}</>;
  }
  return draw();
});
