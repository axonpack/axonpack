import { describe, expect, test } from 'vitest';

import type { Extension } from '../types/markdown.type';
import { createParser, parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const heal = (src: string): unknown => strip(parseInline(src, 'x', true));
const t = (value: string) => ({ type: 'text', value });

describe('healing', () => {
  test('an open marker styles the run to the end', () => {
    expect(heal('a **bo')).toEqual([t('a '), { type: 'strong', children: [t('bo')] }]);
    expect(heal('*it')).toEqual([{ type: 'em', children: [t('it')] }]);
    expect(heal('~~gone')).toEqual([{ type: 'strike', children: [t('gone')] }]);
    expect(heal('***both')).toEqual([
      { type: 'strong', children: [{ type: 'em', children: [t('both')] }] },
    ]);
    expect(heal('use `fo')).toEqual([t('use '), { type: 'code', value: 'fo' }]);
  });

  test('a marker typed at the end is dropped, not shown', () => {
    expect(heal('**bold*')).toEqual([{ type: 'strong', children: [t('bold')] }]);
  });

  test('trailing stars after a space are shown both or neither', () => {
    expect(heal('** not bold *')).toEqual([t('** not bold *')]);
    expect(heal('** not bold **')).toEqual([t('** not bold **')]);
    expect(heal('**a** ** b **')).toEqual([{ type: 'strong', children: [t('a')] }, t(' ** b **')]);
  });

  test('stray stars and snake_case stay text', () => {
    expect(heal('2 * 3')).toEqual([t('2 * 3')]);
    expect(heal('snake_case')).toEqual([t('snake_case')]);
  });

  test('a half-typed link shows its label and never links', () => {
    expect(heal('see [docs](http')).toEqual([t('see '), t('docs')]);
    expect(heal('see [docs')).toEqual([t('see '), t('docs')]);
    expect(JSON.stringify(heal('[docs](https://exa'))).not.toContain('"link"');
  });

  test('a half-typed image shows nothing', () => {
    expect(heal('a ![alt](http')).toEqual([t('a ')]);
    expect(heal('a ![al')).toEqual([t('a ')]);
  });

  test('a URL at the end stays text, a finished one links', () => {
    expect(heal('go https://exa')).toEqual([t('go https://exa')]);
    expect(JSON.stringify(heal('go https://example.com now'))).toContain('"link"');
  });

  test('the scheme allowlist still applies', () => {
    expect(JSON.stringify(heal('[x](javascript:alert(1))'))).not.toContain('"link"');
  });

  test('only the last block is healed, and not once streaming ends', () => {
    const r = parse('**a\n\n**b', { streaming: true });
    expect(strip(r.blocks[0])).toMatchObject({ children: [t('**a')] });
    expect(strip(r.blocks[1])).toMatchObject({ children: [{ type: 'strong' }] });
    expect(strip(parse('**b', { streaming: false }).blocks[0])).toMatchObject({
      children: [t('**b')],
    });
  });

  test('only the last list item is healed', () => {
    const list = parse('- **a\n- **b').blocks[0] as any;
    expect(strip(list.items[0].children[0].children)).toEqual([t('**a')]);
    expect(strip(list.items[1].children[0].children)[0].type).toBe('strong');
  });
});

describe('createParser', () => {
  const doc =
    '---\ntitle: Doc\n---\n# Title\n\nFirst **para**.\n\n- a\n- b *two*\n\n> quote [l](http://x.io)\n\n```ts\nconst x = 1;\n```\n\nlast `code` here with ~~strike~~\n' +
    '\n| a | b |\n|:-|-:|\n| 1 | **2** |\n| 3 | 4 |\n\nafter the table\n' +
    '\n- [ ] todo\n- [x] done\n  - [ ] nested\n\n> - [x] quoted\n' +
    '\nAn image ![alt *x*](https://x.io/a.png "t" =10x20) here\n' +
    '\nSee [the docs][d] and [d], a note[^1].\n\n[d]: https://x.io "T"\n\n[^1]: The note\n  goes on.\n' +
    '\nIntro line\nTerm **one**\n: First *def*\n  more\n: Second\n\nTerm two\n: Def\n\nafter\n' +
    '\nHTML <b>bold</b> <sup>2</sup> <kbd>K</kbd><br><a href="https://x.io">a</a> <img src="https://x.io/i.png" alt="i"> <!-- c --> end\n' +
    '\nMath $x^2$ and \\(y\\), a price $5 and $10, $$\\frac{-b}{2a}$$ and $ b^2 - 4ac $.\n\n$$\n\\frac{a}{b}\n$$\n\n\\[ c \\]\n' +
    '\n<b onclick="x()">hi</b><script>evil()</script><style>p{}</style> after\n' +
    '\n<details open>\n<summary>Sum <i>it</i></summary>\n\n- in **side**\n</details>\n\nlast\n';
  const ALL: Extension[] = [
    'underline',
    'highlight',
    'spoiler',
    'superscript',
    'subscript',
    'emoji',
    'typographer',
    'definitionList',
    'frontmatter',
    'html',
    'math',
  ];

  test.each([[[]], [ALL]])('every prefix matches a full parse (extensions %j)', (extensions) => {
    const next = createParser({ extensions });
    for (let n = 1; n <= doc.length; n += 1) {
      const src = doc.slice(0, n);
      expect(next(src)).toEqual(parse(src, { extensions }));
    }
  });

  test('appending a character keeps finished blocks as the same objects', () => {
    const next = createParser();
    const a = next('One\n\nTwo\n\nThr');
    const b = next('One\n\nTwo\n\nThre');
    expect(b.blocks).toHaveLength(3);
    expect(b.blocks[0]).toBe(a.blocks[0]);
    expect(b.blocks[1]).toBe(a.blocks[1]);
    expect(b.blocks[2]).not.toBe(a.blocks[2]);
  });

  test('a new block freezes the one before it', () => {
    const next = createParser();
    const a = next('One\n\nTwo');
    const b = next('One\n\nTwo\n\nThree');
    expect(b.blocks[0]).toBe(a.blocks[0]);
    expect(b.blocks[1]).toEqual(parse('One\n\nTwo').blocks[1]);
  });

  test('a replaced text starts over', () => {
    const next = createParser();
    next('One\n\nTwo');
    expect(next('Other')).toEqual(parse('Other'));
  });
});

test('pending is set only inside an unclosed fence', () => {
  expect(parse('```ts\nx').pending).toBe('codeBlock');
  expect(parse('> ```\nx').pending).toBe('codeBlock');
  expect(parse('**bo').pending).toBeUndefined();
  expect(parse('```ts\nx\n```').pending).toBeUndefined();
});
