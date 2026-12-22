import { expect, test } from 'vitest';
import { StyleSheet, Text, View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { createParser, parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('each of the five alerts is a callout; other text is a plain quote', () => {
  const kinds = ['NOTE', 'Tip', 'important', 'WARNING', 'caution'].map(
    (k) => (parse(`> [!${k}]\n> Body`).blocks[0] as any).callout
  );
  expect(kinds).toEqual(['note', 'tip', 'important', 'warning', 'caution']);
  const quote = parse('> [!NOPE]\n> Body', { streaming: false }).blocks[0] as any;
  expect(quote.callout).toBeUndefined();
  expect(quote.children[0].children[0].value).toBe('[!NOPE]');
});

test('the marker line is not part of the body, and keys keep their source lines', () => {
  const q = parse('a\n\n> [!TIP]\n> Body').blocks[1] as any;
  expect(q.children.map((c: any) => [c.key, c.children[0].value])).toEqual([['b3', 'Body']]);
});

test('a half-typed marker shows nothing while streaming, and every prefix matches', () => {
  expect((parse('> [!WAR').blocks[0] as any).children).toEqual([]);
  const doc = '> [!WARNING]\n> Careful **now**\n\nAfter.';
  const next = createParser();
  for (let n = 1; n <= doc.length; n += 1)
    expect(next(doc.slice(0, n))).toEqual(parse(doc.slice(0, n)));
});

test('a callout shows its title and border in the kind colour', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown colorScheme="light">{'> [!CAUTION]\n> Hot'}</Markdown>);
  });
  const title = r.root.findAllByType(Text).find((t) => t.props.children === 'Caution')!;
  expect(StyleSheet.flatten(title.props.style).color).toBe('#CF222E');
  const box = r.root
    .findAllByType(View)
    .find((v) => StyleSheet.flatten(v.props.style)?.borderStartColor === '#CF222E');
  expect(box).toBeDefined();
});
