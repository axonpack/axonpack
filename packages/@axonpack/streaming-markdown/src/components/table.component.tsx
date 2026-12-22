import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import type { BlockNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';
import { Inline } from './inline.component';

type TableNode = Extract<BlockNode, { type: 'table' }>;

/**
 * Rows are flex rows, so the cells of a row share its height. Columns line up by measuring: each
 * cell reports its width and every cell in that column takes the widest one as its minimum. Widths
 * only grow, so a streaming table settles as rows arrive.
 */
export function Table({ node, env }: { node: TableNode; env: RenderEnv }) {
  const { s, selectable } = env;
  const [widths, setWidths] = useState<number[]>([]);
  const measure = (c: number, w: number) =>
    setWidths((prev) => {
      if ((prev[c] ?? 0) >= w) return prev;
      const next = [...prev];
      next[c] = w;
      return next;
    });

  return (
    <ScrollView horizontal style={s.table} contentContainerStyle={s.tableContent}>
      <View style={s.tableBox}>
        {[node.head, ...node.rows].map((row, r) => (
          <View key={r} style={[s.tableRow, r === 0 && s.tableHeaderRow]}>
            {row.map((cell, c) => (
              <View
                key={c}
                onLayout={(e) => measure(c, Math.ceil(e.nativeEvent.layout.width))}
                style={[
                  s.tableCell,
                  c > 0 && s.tableCellBorder,
                  r === node.rows.length && s.flushBorder,
                  { minWidth: widths[c] },
                ]}>
                <Text
                  {...env.textProps}
                  selectable={selectable}
                  style={[
                    s.text,
                    r === 0 && s.tableHeader,
                    node.align[c] && { textAlign: node.align[c] },
                  ]}>
                  <Inline nodes={cell} env={env} />
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
