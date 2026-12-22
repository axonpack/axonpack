import { expect, test, vi } from 'vitest';
import { Pressable } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SRC = 'Todo:\n\n- [ ] one\n- [x] two\n  - [X] nested\n- plain';

test('task items carry checked, plain items do not, and the marker is not in the text', () => {
  const list = parse(SRC).blocks[1] as any;
  expect(list.items.map((i: any) => i.checked)).toEqual([false, true, undefined]);
  expect(list.items[0].children[0].children[0].value).toBe('one');
  expect(list.items[1].children[1].items[0].checked).toBe(true);
});

test('keys name the source line, nested items too', () => {
  const list = parse(SRC).blocks[1] as any;
  expect(list.items.map((i: any) => i.key)).toEqual(['b2', 'b3', 'b5']);
  expect(list.items[1].children[1].items[0].key).toBe('b4');
  const quote = parse('a\n\n> x\n>\n> - [ ] y').blocks[1] as any;
  expect(quote.children[1].items[0].key).toBe('b4');
});

test('a box calls onTaskToggle with its line and the new state, and is inert without it', () => {
  const onTaskToggle = vi.fn();
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown onTaskToggle={onTaskToggle}>{SRC}</Markdown>);
  });
  const boxes = r.root.findAllByType(Pressable);
  expect(boxes.map((b) => b.props['aria-checked'])).toEqual([false, true, true]);
  act(() => boxes[0].props.onPress());
  act(() => boxes[2].props.onPress());
  expect(onTaskToggle.mock.calls).toEqual([
    [2, true],
    [4, false],
  ]);
  act(() => {
    r.update(<Markdown>{SRC}</Markdown>);
  });
  expect(r.root.findAllByType(Pressable)[0].props.disabled).toBe(true);
});
