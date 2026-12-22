import { expect, test } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const shown = (text: string, streaming = true) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown streaming={streaming} holdUntilDone={['code', 'table']}>
        {text}
      </Markdown>
    );
  });
  return JSON.stringify(r.toJSON());
};

test('an open code block shows a placeholder until its fence closes', () => {
  expect(shown('```ts\nlet zebra')).toContain('Writing code');
  expect(shown('```ts\nlet zebra')).not.toContain('zebra');
  expect(shown('```ts\nlet zebra\n```')).toContain('zebra');
  // The placeholder already says more is coming, so the caret isn't drawn after it.
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown cursor holdUntilDone={['code']}>
        {'```ts\nlet zebra'}
      </Markdown>
    );
  });
  expect(JSON.stringify(r.toJSON())).not.toContain('▋');
});

test('a table shows a placeholder while it is the last block of a streaming text', () => {
  const table = '| a | b |\n| - | - |\n| 1 | 2 |';
  expect(shown(table)).toContain('Writing a table');
  expect(shown(`${table}\n\nafter`)).not.toContain('Writing a table');
  expect(shown(table, false)).not.toContain('Writing a table');
});

test('nothing is held without the prop', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown>{'```ts\nlet zebra'}</Markdown>);
  });
  expect(JSON.stringify(r.toJSON())).toContain('zebra');
});
