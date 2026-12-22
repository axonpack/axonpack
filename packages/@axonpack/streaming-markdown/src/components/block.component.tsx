import { memo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { BlockNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';
import { Inline } from './inline.component';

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

  const children = (nodes: BlockNode[], tight: boolean) =>
    nodes.map((child, i) => (
      <Block
        key={child.key}
        node={child}
        env={env}
        inItem={tight}
        atEnd={i === nodes.length - 1}
        isLast={isLast && i === nodes.length - 1}
      />
    ));

  switch (node.type) {
    case 'paragraph':
      return (
        <Text
          selectable={selectable}
          style={[s.text, s.paragraph, inItem && s.tight, atEnd && s.flush]}>
          <Inline nodes={node.children} env={env} />
          {isLast && env.showCursor ? <Text style={s.cursor}> ▋</Text> : null}
        </Text>
      );

    case 'heading':
      return (
        <Text
          selectable={selectable}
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
      return (
        <View style={[s.codeBlock, inItem && s.tight, atEnd && s.flush]}>
          {node.lang ? <Text style={s.codeBlockLang}>{node.lang}</Text> : null}
          <ScrollView horizontal contentContainerStyle={s.codeScroll}>
            <Text selectable={selectable} style={s.codeBlockText}>
              {node.value}
            </Text>
          </ScrollView>
        </View>
      );

    case 'list':
      return (
        <View style={[s.list, inItem && s.tight, atEnd && s.flush]}>
          {node.items.map((item, idx) => (
            <View key={item.key} style={s.listItem}>
              <Text style={s.listMarker}>{node.ordered ? `${node.start + idx}.` : '•'}</Text>
              <View style={s.listContent}>{children(item.children, true)}</View>
            </View>
          ))}
        </View>
      );

    case 'blockquote':
      return (
        <View style={[s.blockquote, inItem && s.tight, atEnd && s.flush]}>
          {children(node.children, inItem)}
        </View>
      );

    case 'rule':
      return <View style={s.rule} />;
  }
});
