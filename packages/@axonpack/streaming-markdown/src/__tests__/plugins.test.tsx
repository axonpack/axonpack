import { expect, test, vi } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown, type InlinePlugin } from '../index';
import { createParser, parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const onMention = vi.fn();
const plugins: InlinePlugin[] = [
  {
    name: 'mention',
    pattern: /@(\w+)/,
    render: (n) => (
      <Text testID="mention" onPress={() => onMention(n.groups[0])}>
        {n.value}
      </Text>
    ),
  },
  { name: 'tag', pattern: /#(\w+)/g },
];
const types = (src: string) =>
  parseInline(src, 'k', false, { plugins }).map((n) => (n.type === 'custom' ? n.name : n.type));

test('a plugin matches where a word starts, never in an email, code or a link', () => {
  expect(types('hi @ada, see #news')).toEqual(['text', 'mention', 'text', 'tag']);
  expect(parseInline('@ada', 'k', false, { plugins })[0]).toMatchObject({
    value: '@ada',
    groups: ['ada'],
  });
  expect(types('me@ada.io `@ada` [@ada](https://x.io)')).toEqual(['text', 'code', 'text', 'link']);
  expect(types('**@ada**')).toEqual(['strong']);
});

test('every prefix matches a full parse with plugins on', () => {
  const doc = 'Hi @ada and @bob, about #release\n\n- ask @carol\n';
  const next = createParser({ plugins });
  for (let n = 1; n <= doc.length; n += 1)
    expect(next(doc.slice(0, n))).toEqual(parse(doc.slice(0, n), { plugins }));
});

test('render: the plugin draws its node; without render it is text', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown plugins={plugins} streaming={false}>
        Ping @ada about #news
      </Markdown>
    );
  });
  act(() => r.root.findByProps({ testID: 'mention' }).props.onPress());
  expect(onMention).toHaveBeenCalledWith('ada');
  expect(JSON.stringify(r.toJSON())).toContain('#news');
});
