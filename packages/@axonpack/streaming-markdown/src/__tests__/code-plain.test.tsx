import { expect, test, vi } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

// The highlighter package is not installed.
vi.mock('../utils/highlighter.util', () => ({
  highlighter: undefined,
  fenceLanguage: () => 'plain',
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('without the highlighter, code renders as plain text and nothing throws', () => {
  const log = vi.spyOn(console, 'error');
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown colorScheme="light">{'```ts\nconst x = 1;\n```'}</Markdown>);
  });
  const texts = r.root.findAllByType(Text).map((t: any) => t.props.children);
  expect(texts).toContain('const x = 1;');
  // The renderer's own deprecation notice is the only thing logged.
  expect(log.mock.calls.filter(([m]) => !String(m).includes('react-test-renderer'))).toEqual([]);
});
