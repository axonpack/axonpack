import { expect, test } from 'vitest';

import { blockSource, parse } from '../index';

test('blockSource gives back the markdown of each block', () => {
  const src = '# Title\n\nSome **bold**\ntext.\n\n- a\n- b\n\n```ts\nx\n```\n';
  const { blocks } = parse(src);
  expect(blocks.map((b) => blockSource(src, b))).toEqual([
    '# Title',
    'Some **bold**\ntext.',
    '- a\n- b',
    '```ts\nx\n```',
  ]);
});
