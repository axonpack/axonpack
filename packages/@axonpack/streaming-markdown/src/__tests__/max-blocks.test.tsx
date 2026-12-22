import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('maxBlocks draws only the first blocks, and no caret when the end is cut off', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown maxBlocks={2} cursor>
        {'One\n\nTwo\n\nThree\n\n```\ncode'}
      </Markdown>
    );
  });
  const json = JSON.stringify(r.toJSON());
  expect(json).toContain('One');
  expect(json).toContain('Two');
  expect(json).not.toContain('Three');
  expect(json).not.toContain('code');
  expect(json).not.toContain('▋');
});

test('a maxBlocks above the block count keeps the caret', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown maxBlocks={5} cursor>
        {'One\n\n```\ncode'}
      </Markdown>
    );
  });
  expect(JSON.stringify(r.toJSON())).toContain('▋');
});
