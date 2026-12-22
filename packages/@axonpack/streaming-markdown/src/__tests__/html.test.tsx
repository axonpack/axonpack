import { expect, test } from 'vitest';
import { Image, Pressable } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const t = (value: string) => ({ type: 'text', value });
const ext = { extensions: ['html' as const] };
const inl = (src: string, heal = false) => strip(parseInline(src, 'k', heal, ext));

test('allowed tags map to the same nodes as markdown', () => {
  expect(inl('<b>a</b> <i>b</i> <s>c</s> <u>d</u> <mark>e</mark> x<sup>2</sup>')).toEqual([
    { type: 'strong', children: [t('a')] },
    t(' '),
    { type: 'em', children: [t('b')] },
    t(' '),
    { type: 'strike', children: [t('c')] },
    t(' '),
    { type: 'underline', children: [t('d')] },
    t(' '),
    { type: 'mark', children: [t('e')] },
    t(' x'),
    { type: 'sup', children: [t('2')] },
  ]);
  expect(inl('Press <kbd>Ctrl</kbd>+<kbd>C</kbd><br>done')).toEqual([
    t('Press '),
    { type: 'code', value: 'Ctrl' },
    t('+'),
    { type: 'code', value: 'C' },
    { type: 'break' },
    t('done'),
  ]);
  expect(inl('<a href="https://x.io" onclick="evil()">site</a>')).toEqual([
    { type: 'link', href: 'https://x.io', children: [t('site')] },
  ]);
  expect(inl('<img src="https://x.io/a.png" alt="A" width="40" onerror="evil()">')).toEqual([
    { type: 'image', src: 'https://x.io/a.png', alt: 'A', width: 40 },
  ]);
});

test('script, style and comments are dropped whole; other tags stay as text', () => {
  expect(inl('a<script>alert(1)</script>b<style>p{}</style>c<!-- note -->d')).toEqual([t('abcd')]);
  expect(inl('a<script>alert(1)')).toEqual([t('a')]);
  expect(inl('use <div onclick="x"> here')).toEqual([t('use <div onclick="x"> here')]);
  expect(inl('<b onmouseover="x()">b</b>')).toEqual([{ type: 'strong', children: [t('b')] }]);
});

test('a blocked scheme is never a link, and off by default the tags are text', () => {
  expect(inl('<a href="javascript:alert(1)">x</a>')).toEqual([t('x')]);
  expect(strip(parseInline('<b>a</b>', 'k'))).toEqual([t('<b>a</b>')]);
});

test('while streaming, a half-typed tag shows nothing and an open one styles to the end', () => {
  expect(inl('H<su', true)).toEqual([t('H')]);
  expect(inl('x <img src="https://x', true)).toEqual([t('x ')]);
  expect(inl('<b>bold</b', true)).toEqual([{ type: 'strong', children: [t('bold')] }]);
  expect(inl('a < b', true)).toEqual([t('a < b')]);
});

test('while streaming, a script, style or comment never shows, not even half typed', () => {
  for (const doc of [
    '<b onclick="x()">hi</b><script>evil()</script>',
    'a<STYLE>p{}</STYLE>',
    'a<!-- c -->',
  ]) {
    for (let n = 1; n <= doc.length; n += 1) {
      const text = JSON.stringify(inl(doc.slice(0, n), true));
      expect(text).not.toMatch(/<\/?(s|st|sc|!)|evil|p\{|onclick/i);
    }
  }
});

test('details: the summary, the open attribute and markdown inside', () => {
  const { blocks } = parse(
    'Before\n<details open>\n<summary>More **info**</summary>\n\n- one\n</details>\nAfter',
    ext
  );
  expect(strip(blocks)).toEqual([
    { type: 'paragraph', children: [t('Before')] },
    {
      type: 'details',
      summary: [t('More '), { type: 'strong', children: [t('info')] }],
      expanded: true,
      children: [
        {
          type: 'list',
          ordered: false,
          start: 1,
          items: [{ children: [{ type: 'paragraph', children: [t('one')] }] }],
        },
      ],
    },
    { type: 'paragraph', children: [t('After')] },
  ]);
  // Nested, and unclosed while streaming.
  expect(parse('<details>\n<details>\nx\n</details>\ny\n</details>', ext).blocks).toHaveLength(1);
  expect(parse('<details><summary>S</summary>\nbody', ext).blocks[0].type).toBe('details');
});

test('render: details toggles, a data: image does not load', async () => {
  let r!: ReturnType<typeof create>;
  await act(async () => {
    r = create(
      <Markdown extensions={['html']} streaming={false}>
        {
          '<details><summary>Show</summary>\nHidden text\n</details>\n\n<img src="data:image/png;base64,AA" alt="bad">'
        }
      </Markdown>
    );
  });
  expect(JSON.stringify(r.toJSON())).not.toContain('Hidden text');
  expect(r.root.findAllByType(Image)).toHaveLength(0);
  expect(JSON.stringify(r.toJSON())).toContain('bad');
  act(() => r.root.findByType(Pressable).props.onPress());
  expect(JSON.stringify(r.toJSON())).toContain('Hidden text');
});
