/* oxlint-disable no-script-url */
import { describe, expect, test } from 'vitest';

import { parseInline } from '../utils/parse-inline.util';

// Strip keys so expectations stay readable.
const shape = (src: string): unknown =>
  JSON.parse(JSON.stringify(parseInline(src, 'x'), (k, v) => (k === 'key' ? undefined : v)));

const t = (value: string) => ({ type: 'text', value });

describe('emphasis', () => {
  test('bold, italic, both, strike', () => {
    expect(shape('**a**')).toEqual([{ type: 'strong', children: [t('a')] }]);
    expect(shape('*a*')).toEqual([{ type: 'em', children: [t('a')] }]);
    expect(shape('_a_')).toEqual([{ type: 'em', children: [t('a')] }]);
    expect(shape('***a***')).toEqual([
      { type: 'strong', children: [{ type: 'em', children: [t('a')] }] },
    ]);
    expect(shape('~~a~~')).toEqual([{ type: 'strike', children: [t('a')] }]);
  });

  test('stray stars, snake_case and unclosed delimiters stay text', () => {
    expect(shape('2 * 3 * 4')).toEqual([t('2 * 3 * 4')]);
    expect(shape('snake_case_name')).toEqual([t('snake_case_name')]);
    expect(shape('**bo')).toEqual([t('**bo')]);
  });

  test('a single star closes after nested bold', () => {
    expect(shape('*a **b** c*')).toEqual([
      { type: 'em', children: [t('a '), { type: 'strong', children: [t('b')] }, t(' c')] },
    ]);
  });
});

describe('underscore emphasis', () => {
  test('__bold__ is strong, alone and next to other emphasis', () => {
    const strong = { type: 'strong', children: [t('B')] };
    expect(shape('__B__')).toEqual([strong]);
    expect(shape('__B__ _I_')).toEqual([strong, t(' '), { type: 'em', children: [t('I')] }]);
    expect(shape('**a** __b__')).toEqual([
      { type: 'strong', children: [t('a')] },
      t(' '),
      { type: 'strong', children: [t('b')] },
    ]);
  });

  test('double underscores inside a word stay text', () => {
    expect(shape('snake__case__name')).toEqual([t('snake__case__name')]);
    expect(shape('__init__.py')).toEqual([{ type: 'strong', children: [t('init')] }, t('.py')]);
  });
});

describe('code, escapes, entities, breaks', () => {
  test('code span, with a longer fence', () => {
    expect(shape('`a*b*`')).toEqual([{ type: 'code', value: 'a*b*' }]);
    expect(shape('``a`b``')).toEqual([{ type: 'code', value: 'a`b' }]);
  });

  test('escapes only punctuation', () => {
    expect(shape('\\*a\\*')).toEqual([t('*a*')]);
    expect(shape('C:\\path')).toEqual([t('C:\\path')]);
  });

  test('entities', () => {
    expect(shape('a &amp; b &#169; &bogus;')).toEqual([t('a & b \u00a9 &bogus;')]);
  });

  test('a single newline is a line break, with or without trailing spaces', () => {
    expect(shape('a  \nb')).toEqual([t('a'), { type: 'break' }, t('b')]);
    expect(shape('a\\\nb')).toEqual([t('a'), { type: 'break' }, t('b')]);
    expect(shape('a\nb')).toEqual([t('a'), { type: 'break' }, t('b')]);
  });
});

describe('links', () => {
  test('inline link with a title and nested parens', () => {
    expect(shape('[x](https://a.b/c_(d) "t")')).toEqual([
      { type: 'link', href: 'https://a.b/c_(d)', children: [t('x')] },
    ]);
  });

  test('bare and angle autolinks, without trailing punctuation', () => {
    expect(shape('see https://a.b/c.')).toEqual([
      t('see '),
      { type: 'link', href: 'https://a.b/c', children: [t('https://a.b/c')] },
      t('.'),
    ]);
    expect(shape('<mailto:a@b.c>')).toEqual([
      { type: 'link', href: 'mailto:a@b.c', children: [t('mailto:a@b.c')] },
    ]);
  });

  test('a bare URL stops at quotes and angle brackets', () => {
    expect(shape('<iframe src="https://evil"></iframe>ok')).toEqual([
      t('<iframe src="'),
      { type: 'link', href: 'https://evil', children: [t('https://evil')] },
      t('"></iframe>ok'),
    ]);
    expect(JSON.stringify(shape("'https://a.b'"))).toContain('"href":"https://a.b"');
  });

  test('an unfinished link stays text', () => {
    expect(shape('[x](http')).toEqual([t('[x](http')]);
  });
});

describe('link schemes', () => {
  test.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:x',
    'data:text/html,hi',
    'vbscript:x',
  ])('a blocked scheme (%s) renders as plain text', (href) => {
    expect(shape(`a [x](${href}) b`)).toEqual([t('a '), t('x'), t(' b')]);
  });

  test('http, https, mailto, tel and relative links stay links', () => {
    for (const href of [
      'http://a.b',
      'HTTPS://a.b',
      'mailto:a@b.c',
      'tel:123',
      '/docs/x',
      '#top',
      '//a.b',
    ]) {
      expect(shape(`[x](${href})`)).toEqual([{ type: 'link', href, children: [t('x')] }]);
    }
  });
});
