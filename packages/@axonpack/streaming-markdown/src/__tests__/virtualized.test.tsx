import { expect, test } from 'vitest';
import { FlatList } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('virtualized draws the blocks as FlatList rows, keyed like the blocks', () => {
  const text = Array.from({ length: 50 }, (_, i) => `Paragraph ${i}`).join('\n\n');
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown virtualized>{text}</Markdown>);
  });
  const list = r.root.findByType(FlatList);
  expect(list.props.data).toHaveLength(50);
  expect(list.props.keyExtractor(list.props.data[3])).toBe('b6');
  const json = JSON.stringify(r.toJSON());
  expect(json).toContain('Paragraph 0');
  // Only the first window is drawn.
  expect(json).not.toContain('Paragraph 49');
});

test('without virtualized there is no FlatList', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown>One</Markdown>);
  });
  expect(r.root.findAllByType(FlatList)).toHaveLength(0);
});
