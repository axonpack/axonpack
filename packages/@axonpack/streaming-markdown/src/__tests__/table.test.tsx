import { expect, test } from 'vitest';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const cellText = (cell: any[]) => cell.map((n) => n.value ?? n.children?.[0]?.value).join('');

test('a table with alignment, inline cells and escaped pipes', () => {
  const [t] = parse('| a | b | c |\n|:--|:-:|--:|\n| **x** | `|` | 1 \\| 2 |\n| y |', {
    streaming: false,
  }).blocks as any[];
  expect(t).toMatchObject({ type: 'table', align: ['left', 'center', 'right'], open: false });
  expect(t.head.map(cellText)).toEqual(['a', 'b', 'c']);
  expect(strip(t.rows[0][0])).toEqual([
    { type: 'strong', children: [{ type: 'text', value: 'x' }] },
  ]);
  expect(strip(t.rows[0][1])).toEqual([{ type: 'code', value: '|' }]);
  expect(t.rows[0][2].map((n: any) => n.value).join('')).toBe('1 | 2');
  // A short row is padded to the header's width.
  expect(t.rows[1]).toHaveLength(3);
});

test('a pipe in a sentence is not a table, and a mismatched delimiter row is not either', () => {
  expect(parse('a | b', { streaming: false }).blocks[0].type).toBe('paragraph');
  expect(parse('| a | b |\n| --- |', { streaming: false }).blocks[0].type).toBe('paragraph');
});

test('while streaming, a header alone or with half a delimiter row is already a table', () => {
  expect(parse('| a | b |').blocks[0]).toMatchObject({ type: 'table', open: true, rows: [] });
  expect(parse('| a | b |\n| --- | :-').blocks[0]).toMatchObject({ type: 'table', open: true });
  expect(parse('| a | b |\n| :-').blocks[0]).toMatchObject({ type: 'table', open: true });
  expect(parse('| a | b |', { streaming: false }).blocks[0].type).toBe('paragraph');
  // A half-typed last cell is healed like any other last text.
  const [t] = parse('| a | b |\n|---|---|\n| 1 | **bo').blocks as any[];
  expect(t.rows[0][1][0].type).toBe('strong');
});

test('a table renders in a sideways scroller, header bold, alignment kept', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown colorScheme="light" streaming={false}>
        {'| a | b |\n|---|--:|\n| 1 | 2 |'}
      </Markdown>
    );
  });
  expect(r.root.findByType(ScrollView).props.horizontal).toBe(true);
  const flat = (n: any): string =>
    []
      .concat(n.children)
      .map((c: any) => (typeof c === 'string' ? c : flat(c)))
      .join('');
  const style = (txt: string) =>
    StyleSheet.flatten(r.root.findAllByType(Text).find((t) => flat(t) === txt)!.props.style);
  expect(style('a').fontWeight).toBe('700');
  expect(style('2').textAlign).toBe('right');
});
