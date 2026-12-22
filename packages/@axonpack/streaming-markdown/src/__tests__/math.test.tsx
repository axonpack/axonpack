import { expect, test } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';
import { texText } from '../utils/tex-text.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const on = { extensions: ['math' as const] };
const inl = (src: string, heal = false) => strip(parseInline(src, 'k', heal, on));
const t = (value: string) => ({ type: 'text', value });
const m = (value: string) => ({ type: 'math', value });

test('inline math in its three forms', () => {
  expect(inl('Area $\\pi r^2$, $$x$$ and \\(a+b\\).')).toEqual([
    t('Area '),
    m('\\pi r^2'),
    t(', '),
    m('x'),
    t(' and '),
    m('a+b'),
    t('.'),
  ]);
  expect(inl('$a\\$b$')).toEqual([m('a\\$b')]);
});

test('prices and lone dollars stay text', () => {
  for (const s of ['It costs $5 and $10.', 'Pay $5, or $6.', '$5/$6', 'a $ b $ c', 'cost: $'])
    expect(inl(s)).toEqual([t(s)]);
  expect(strip(parseInline('$x$', 'k'))).toEqual([t('$x$')]);
});

test('a price before math does not pair with it', () => {
  expect(inl('Pay $5, get $x^2$ back')).toEqual([t('Pay $5, get '), m('x^2'), t(' back')]);
  expect(inl('From $5 to $10, and $y$.')).toEqual([t('From $5 to $10, and '), m('y'), t('.')]);
  expect(inl('$a$ costs $3')).toEqual([m('a'), t(' costs $3')]);
  expect(inl('$3 for $n$ items, $4 each')).toEqual([t('$3 for '), m('n'), t(' items, $4 each')]);
});

test('spaces inside the dollars only for content that is clearly TeX', () => {
  expect(inl('so $ b^2 - 4ac $ here')).toEqual([t('so '), m('b^2 - 4ac'), t(' here')]);
  expect(inl('$ \\alpha $')).toEqual([m('\\alpha')]);
  for (const s of ['$ 5 and $ 10', 'a $ b $ c', '$ x^2 $5']) expect(inl(s)).toEqual([t(s)]);
});

test('while streaming, an open run is math to the end, but not a price', () => {
  expect(inl('so $x^2 + ', true)).toEqual([t('so '), m('x^2 + ')]);
  expect(inl('so \\(x', true)).toEqual([t('so '), m('x')]);
  expect(inl('I paid $5', true)).toEqual([t('I paid $5')]);
});

test('while streaming, half of a closing $$ never shows in the math', () => {
  const src = 'So $$\\frac{-b}{2a}$$ done';
  for (let n = 1; n <= src.length; n += 1)
    for (const node of inl(src.slice(0, n), true))
      if (node.type === 'math') expect(node.value).not.toMatch(/\$$/);
});

test('math blocks: $$ and \\[, one line or many, open while streaming', () => {
  const b = (src: string, o = {}) => strip(parse(src, { ...on, ...o }).blocks);
  expect(b('Text\n$$\n\\int_0^1 x\\,dx\n$$\nafter')).toEqual([
    { type: 'paragraph', children: [t('Text')] },
    { type: 'mathBlock', value: '\\int_0^1 x\\,dx', open: false },
    { type: 'paragraph', children: [t('after')] },
  ]);
  expect(b('$$ E = mc^2 $$')).toEqual([{ type: 'mathBlock', value: 'E = mc^2', open: false }]);
  expect(b('\\[\na^2 + b^2\n\\]')).toEqual([
    { type: 'mathBlock', value: 'a^2 + b^2', open: false },
  ]);
  expect(b('$$\n\\frac{1}{')).toEqual([{ type: 'mathBlock', value: '\\frac{1}{', open: true }]);
  // `$$x$$ and more` is inline, not a block.
  expect(b('$$x$$ and more')[0].type).toBe('paragraph');
  expect(b('$$\nx\n$$', { extensions: [] })[0].type).toBe('paragraph');
});

test('render: TeX as written without a renderer, and math renderers take over', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown extensions={['math']} streaming={false}>
        {'Inline $x^2$\n\n$$\n\\sqrt{2}\n$$'}
      </Markdown>
    );
  });
  const json = JSON.stringify(r.toJSON());
  expect(json).toContain('x^2');
  expect(json).toContain('\\\\sqrt{2}');
  act(() => {
    r.update(
      <Markdown
        extensions={['math']}
        streaming={false}
        renderers={{
          math: (n) => <Text testID="m">{`[${n.value}]`}</Text>,
          mathBlock: (n) => <Text testID="mb">{`[[${n.value}]]`}</Text>,
        }}>
        {'Inline $x^2$\n\n$$\n\\sqrt{2}\n$$'}
      </Markdown>
    );
  });
  expect(r.root.findByProps({ testID: 'm' }).props.children).toBe('[x^2]');
  expect(r.root.findByProps({ testID: 'mb' }).props.children).toBe('[[\\sqrt{2}]]');
});

test('texText reads common TeX as Unicode', () => {
  expect(texText('ax^2 + bx + c = 0')).toBe('ax² + bx + c = 0');
  expect(texText('a \\ne 0')).toBe('a ≠ 0');
  expect(texText('\\Delta = b^2 - 4ac')).toBe('Δ = b² - 4ac');
  expect(texText('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')).toBe('x = (-b ± √(b² - 4ac))/2a');
  expect(texText('e^{i\\pi} + 1 = 0')).toBe('e^(iπ) + 1 = 0');
  expect(texText('x_{12}')).toBe('x₁₂');
  expect(texText('x_{n+1}')).toBe('x_(n+1)');
  expect(texText('\\int_0^1 x\\,dx = \\frac{1}{3}')).toBe('∫₀¹ x dx = 1/3');
  expect(texText('\\text{if } x \\in \\mathbb{R}')).toContain('if x ∈');
});
