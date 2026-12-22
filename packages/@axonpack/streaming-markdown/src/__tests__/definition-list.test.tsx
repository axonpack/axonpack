import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const t = (value: string) => ({ type: 'text', value });
const on = { extensions: ['definitionList' as const] };

test('a term and its definitions, with the line before as its own paragraph', () => {
  const { blocks } = parse('Intro\nTerm\n: One\n  more\n: Two\n\nNext\n: Three', on);
  expect(strip(blocks)).toEqual([
    { type: 'paragraph', children: [t('Intro')] },
    {
      type: 'definitionList',
      items: [
        { term: [t('Term')], definitions: [[t('One'), { type: 'break' }, t('more')], [t('Two')]] },
      ],
    },
    { type: 'definitionList', items: [{ term: [t('Next')], definitions: [[t('Three')]] }] },
  ]);
});

test('off by default, and a lone colon already makes the list while streaming', () => {
  expect(parse('Term\n: def').blocks[0].type).toBe('paragraph');
  expect(strip(parse('Term\n:', on).blocks)).toEqual([
    { type: 'definitionList', items: [{ term: [t('Term')], definitions: [[]] }] },
  ]);
  // The last definition heals.
  expect(strip(parse('Term\n: **bo', on).blocks[0]).items[0].definitions[0][0].type).toBe('strong');
});

test('render: the term and each definition', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown extensions={['definitionList']} streaming={false}>
        {'Latency\n: Time to the first token'}
      </Markdown>
    );
  });
  const text = JSON.stringify(r.toJSON());
  expect(text).toContain('Latency');
  expect(text).toContain('Time to the first token');
});
