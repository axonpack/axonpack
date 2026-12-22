import { expect, test, vi } from 'vitest';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const render = (src: string, props = {}) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown colorScheme="light" {...props}>
        {src}
      </Markdown>
    );
  });
  return r.root;
};

const flat = (node: any): string =>
  []
    .concat(node.children)
    .map((c: any) => (typeof c === 'string' ? c : flat(c)))
    .join('');

test('bold renders as styled text, with no asterisks left', () => {
  const root = render('Pick **three** ideas:\n\n1. First\n2. Second');
  const texts = root.findAllByType(Text).map(flat);
  expect(texts).toContain('Pick three ideas:');
  expect(texts.join('|')).not.toContain('*');
  expect(texts).toEqual(expect.arrayContaining(['1.', '2.', 'First', 'Second']));
  const bold = root.findAllByType(Text).find((t) => flat(t) === 'three')!;
  expect(JSON.stringify(bold.props.style)).toContain('700');
});

test('headings have the header role and keep their own size', () => {
  const h = render('## Title').findByProps({ accessibilityRole: 'header' });
  expect(JSON.stringify(h.props.style)).toContain('23');
});

test('links have the link role and call onLinkPress', () => {
  const onLinkPress = vi.fn();
  const link = render('[a](https://x.y)', { onLinkPress }).findByProps({
    accessibilityRole: 'link',
  });
  link.props.onPress();
  expect(onLinkPress).toHaveBeenCalledWith('https://x.y');
});

test('text is selectable by default and can be switched off', () => {
  expect(render('a').findAllByType(Text)[0].props.selectable).toBe(true);
  expect(render('a', { selectable: false }).findAllByType(Text)[0].props.selectable).toBe(false);
});

test('dark scheme changes the text colour', () => {
  const colour = (scheme: string) =>
    JSON.stringify(render('a', { colorScheme: scheme }).findAllByType(Text)[0].props.style);
  expect(colour('dark')).not.toEqual(colour('light'));
});

test('relative links go to onLinkPress only, never to Linking', () => {
  const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(true);
  render('[a](/docs/x) [b](https://x.y)')
    .findAllByProps({ accessibilityRole: 'link' })
    .forEach((l) => l.props.onPress());
  expect(open.mock.calls).toEqual([['https://x.y']]);
  open.mockRestore();
});

test('the last block in a list item or quote has no bottom margin of its own', () => {
  const gap = (src: string, marker: string) => {
    const node = render(src)
      .findAllByType(Text)
      .find((t) => flat(t).startsWith(marker))!;
    return StyleSheet.flatten(node.props.style).marginBottom;
  };
  expect(gap('- a\n  - b\n- c', 'b')).toBe(0);
  expect(gap('- a\n  b2\n\n  c2', 'a')).toBe(4);
  expect(gap('> a\n>\n> b', 'b')).toBe(0);
  const nested = render('- a\n  - b')
    .findAllByType(View)
    .filter((v) => StyleSheet.flatten(v.props.style)?.marginBottom === 0);
  expect(nested.length).toBeGreaterThan(0);
});

test('a code block scrolls sideways and shows the scroll indicator', () => {
  const scroller = render('```\nx\n```').findByType(ScrollView);
  expect(scroller.props.horizontal).toBe(true);
  expect(scroller.props.showsHorizontalScrollIndicator).not.toBe(false);
  expect(StyleSheet.flatten(scroller.props.contentContainerStyle).paddingBottom).toBeGreaterThan(0);
});

test('a code block is highlighted and Copy calls onCopy with the code', () => {
  const onCopy = vi.fn();
  const root = render('```ts\nconst x = 1;\n```', { onCopy });
  const colours = root
    .findAllByType(Text)
    .map((t: any) => StyleSheet.flatten(t.props.style)?.color)
    .filter(Boolean);
  expect(new Set(colours).size).toBeGreaterThan(2);
  const copy = root.findAllByType(Pressable)[0];
  expect(copy.props.accessibilityLabel).toBe('Copy code');
  act(() => copy.props.onPress());
  expect(onCopy).toHaveBeenCalledWith('const x = 1;');
});

test('no Copy button without onCopy', () => {
  expect(render('```ts\nx\n```').findAllByType(Pressable)).toHaveLength(0);
});

test('highlight={false} renders code plain even with the highlighter installed', () => {
  const root = render('```ts\nconst x = 1;\n```', { highlight: false });
  const colours = root
    .findAllByType(Text)
    .map((t: any) => StyleSheet.flatten(t.props.style)?.color)
    .filter(Boolean);
  expect(new Set(colours).size).toBeLessThanOrEqual(2);
  expect(flat(root.findAllByType(ScrollView)[0])).toBe('const x = 1;');
});

test('highlighted code uses the code font, size and line height', () => {
  const root = render('```ts\nconst x = 1;\n```');
  const styles = root.findAllByType(Text).map((t: any) => StyleSheet.flatten(t.props.style) ?? {});
  const mono = styles.find((st) => st.lineHeight === 20)!;
  expect(mono.fontFamily).toBe('monospace');
  // The highlighter's own block text: same family and size as the plain code path.
  const block = styles.find((st) => st.whiteSpace === 'pre')!;
  expect(block.fontFamily).toBe(mono.fontFamily);
  expect(block.fontSize).toBe(13.5);
});
