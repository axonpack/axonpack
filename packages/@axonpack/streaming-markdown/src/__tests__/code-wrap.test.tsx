import { expect, test } from 'vitest';
import { Pressable, ScrollView } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const code = '```ts\nconst x = 1;\n```';

test('Wrap shows only with allowWrap, and swaps the sideways scroll for wrapped lines', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown streaming={false}>{code}</Markdown>);
  });
  expect(r.root.findAll((n) => n.props.accessibilityLabel === 'Wrap lines')).toHaveLength(0);
  act(() => {
    r.update(
      <Markdown streaming={false} allowWrap>
        {code}
      </Markdown>
    );
  });
  const wrap = r.root.findByProps({ accessibilityLabel: 'Wrap lines' });
  expect(wrap.type).toBe(Pressable);
  expect(r.root.findAllByType(ScrollView)).toHaveLength(1);
  act(() => wrap.props.onPress());
  expect(r.root.findAllByType(ScrollView)).toHaveLength(0);
  expect(JSON.stringify(r.toJSON())).toContain('const');
  // On the web the highlighter's `white-space: pre` is undone, or the lines would still not wrap.
  expect(JSON.stringify(r.toJSON())).toContain('pre-wrap');
});
