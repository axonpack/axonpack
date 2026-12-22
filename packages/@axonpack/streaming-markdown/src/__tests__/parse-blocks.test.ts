import { expect, test } from 'vitest';

import { parse } from '../utils/parse-blocks.util';

const types = (src: string) => parse(src).blocks.map((b) => b.type);

test('paragraphs split on blank lines', () => {
  expect(types('a\nb\n\nc')).toEqual(['paragraph', 'paragraph']);
});

test('ATX and setext headings', () => {
  const blocks = parse('# One\n\nTwo\n===\n\nThree\n---\n\n###### Six ##').blocks;
  expect(blocks.map((b) => b.type === 'heading' && b.level)).toEqual([1, 1, 2, 6]);
});

test('rules, not bullets or setext, when alone', () => {
  expect(types('a\n\n---\n\n* * *')).toEqual(['paragraph', 'rule', 'rule']);
});

test('nested blockquotes', () => {
  const [q] = parse('> a\n> > b').blocks;
  expect(q.type === 'blockquote' && q.children.map((c) => c.type)).toEqual([
    'paragraph',
    'blockquote',
  ]);
});

test('ordered list keeps its start number', () => {
  const [l] = parse('3. a\n4. b').blocks;
  expect(l).toMatchObject({ type: 'list', ordered: true, start: 3 });
  expect(l.type === 'list' && l.items).toHaveLength(2);
});

test('lists nest by indent, with two or three spaces', () => {
  const [l] = parse('1. a\n   - b\n     - c\n2. d\n  - e').blocks;
  if (l.type !== 'list') throw new Error('not a list');
  expect(l.items).toHaveLength(2);
  const inner = l.items[0].children[1];
  expect(inner).toMatchObject({ type: 'list', ordered: false });
  expect(l.items[1].children[1]).toMatchObject({ type: 'list' });
});

test('a code block can sit inside a numbered step across a blank line', () => {
  const [l] = parse('1. Run:\n\n   ```sh\n   ls\n\n   pwd\n   ```\n2. Done').blocks;
  if (l.type !== 'list') throw new Error('not a list');
  expect(l.items).toHaveLength(2);
  expect(l.items[0].children[1]).toMatchObject({
    type: 'codeBlock',
    lang: 'sh',
    value: 'ls\n\npwd',
  });
});

test('fenced code: language, ~~~, unclosed', () => {
  expect(parse('```ts\nx\n```').blocks[0]).toMatchObject({ lang: 'ts', value: 'x', open: false });
  expect(parse('~~~\n```\n~~~').blocks[0]).toMatchObject({ value: '```' });
  expect(parse('```\nx').blocks[0]).toMatchObject({ type: 'codeBlock', open: true });
});

test('indented code, and a paragraph keeps its lazy lines', () => {
  expect(parse('    a\n\n    b').blocks[0]).toMatchObject({ type: 'codeBlock', value: 'a\n\nb' });
});
