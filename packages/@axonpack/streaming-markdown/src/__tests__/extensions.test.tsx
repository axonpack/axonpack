import { expect, test } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import type { Extension } from '../types/markdown.type';
import { createParser, parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ALL: Extension[] = ['underline', 'highlight', 'spoiler', 'superscript', 'subscript'];
const types = (src: string, extensions = ALL, heal = false) =>
  parseInline(src, 'k', heal, { extensions }).map((n) => n.type);

test('each extension makes its run, and is plain text when off', () => {
  expect(types('++u++ ==m== ||s|| x^2^ H~2~O')).toEqual([
    'underline',
    'text',
    'mark',
    'text',
    'spoiler',
    'text',
    'sup',
    'text',
    'sub',
    'text',
  ]);
  expect(types('++u++ ==m== ||s|| x^2^ H~2~O', [])).toEqual(['text']);
  // `~~` is still strikethrough with subscript on.
  expect(types('~~gone~~')).toEqual(['strike']);
});

test('plain text with the characters stays plain', () => {
  expect(types('a == b, 2^n and ~5 min')).toEqual(['text']);
});

test('while streaming, two-character markers heal and a lone ^ or ~ does not', () => {
  expect(types('==hal', ALL, true)).toEqual(['mark']);
  expect(types('||secr', ALL, true)).toEqual(['spoiler']);
  expect(types('x^2', ALL, true)).toEqual(['text']);
  const doc = 'A ++b++ ==c== ||d|| e^2^ f~3~ end';
  const next = createParser({ extensions: ALL });
  for (let n = 1; n <= doc.length; n += 1)
    expect(next(doc.slice(0, n))).toEqual(parse(doc.slice(0, n), { extensions: ALL }));
});

test('render: Unicode scripts, a smaller run when there is none, and a spoiler that reveals', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown colorScheme="light" extensions={ALL}>
        x^2^ H~2~O y^ab^ ||secret||
      </Markdown>
    );
  });
  const flat = (n: any): string =>
    []
      .concat(n.children)
      .map((c: any) => (typeof c === 'string' ? c : flat(c)))
      .join('');
  expect(flat(r.root.findAllByType(Text)[0])).toContain('x² H₂O y');
  const spoiler = r.root.findByProps({ accessibilityLabel: 'Spoiler, tap to show' });
  act(() => spoiler.props.onPress());
  expect(r.root.findAllByProps({ accessibilityLabel: 'Spoiler, tap to show' })).toHaveLength(0);
});

test('emoji shortcodes, only when on, and not inside code', () => {
  const text = (src: string, extensions: Extension[]) =>
    parseInline(src, 'k', false, { extensions })
      .map((n: any) => n.value)
      .join('|');
  expect(text('Ship it :rocket: :+1: :nope:', ['emoji'])).toBe('Ship it 🚀 👍 :nope:');
  expect(text(':rocket:', [])).toBe(':rocket:');
  expect(text('`:rocket:`', ['emoji'])).toBe(':rocket:');
});

test('typographer: quotes, dashes, ellipsis and symbols, but not in code', () => {
  const text = (src: string, extensions: Extension[]) =>
    parseInline(src, 'k', false, { extensions })
      .map((n: any) => n.value ?? n.children?.[0]?.value)
      .join('|');
  const on: Extension[] = ['typographer'];
  expect(text(`"Hi" -- it's (c) 2026... ---a +-1`, on)).toBe(
    '\u201cHi\u201d \u2013 it\u2019s \u00a9 2026\u2026 \u2014a \u00b11'
  );
  expect(text(`**"bold"** '\`a--b\`'`, on)).toBe('\u201cbold\u201d| \u2018|a--b|\u2019');
  expect(text('"a" --', [])).toBe('"a" --');
});
