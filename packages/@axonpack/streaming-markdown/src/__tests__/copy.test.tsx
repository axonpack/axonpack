import { afterEach, expect, test, vi } from 'vitest';
import { Pressable, Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

const clip = vi.hoisted(() => ({ copy: undefined as undefined | ((t: string) => void) }));
vi.mock('../utils/clipboard.util', () => ({
  get copyToClipboard() {
    return clip.copy;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = '```ts\nconst x = 1;\n```';
const render = (props = {}) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown colorScheme="light" {...props}>
        {CODE}
      </Markdown>
    );
  });
  return r.root;
};
const press = (root: ReturnType<typeof render>) => {
  const button = root.findAllByType(Pressable)[0];
  expect(button.props.accessibilityLabel).toBe('Copy code');
  act(() => button.props.onPress());
};

afterEach(() => {
  clip.copy = undefined;
  vi.useRealTimers();
});

test('onCopy is used before the clipboard', () => {
  clip.copy = vi.fn();
  const onCopy = vi.fn();
  press(render({ allowCopy: true, onCopy }));
  expect(onCopy).toHaveBeenCalledWith('const x = 1;');
  expect(clip.copy).not.toHaveBeenCalled();
});

test('the clipboard is used without onCopy, and the label says Copied for a moment', () => {
  vi.useFakeTimers();
  clip.copy = vi.fn();
  const root = render({ allowCopy: true });
  press(root);
  expect(clip.copy).toHaveBeenCalledWith('const x = 1;');
  const label = () => root.findAllByType(Text).some((t) => t.props.children === 'Copied');
  expect(label()).toBe(true);
  act(() => {
    vi.advanceTimersByTime(1600);
  });
  expect(label()).toBe(false);
});

test('no button when neither onCopy nor the clipboard is there', () => {
  expect(render({ allowCopy: true }).findAllByType(Pressable)).toHaveLength(0);
});

test('no button without allowCopy, even with onCopy and the clipboard', () => {
  clip.copy = vi.fn();
  expect(render({ onCopy: vi.fn() }).findAllByType(Pressable)).toHaveLength(0);
});
