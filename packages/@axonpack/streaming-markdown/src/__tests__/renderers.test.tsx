import { expect, test } from 'vitest';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const render = (el: React.ReactElement) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(el);
  });
  return r;
};

test('a renderer replaces a node, gets its drawn children, and can keep the default', () => {
  const r = render(
    <Markdown
      streaming={false}
      renderers={{
        heading: (node, { children }) => <Text testID={`h${node.level}`}>{children}</Text>,
        // Per-URL styling: internal links in green, the rest as built in.
        link: (node, { children }) =>
          node.href.startsWith('/') ? (
            <Text testID="internal" style={{ color: 'green' }}>
              {children}
            </Text>
          ) : undefined,
        rule: (_, { renderDefault }) => <Text testID="wrapped">{renderDefault()}</Text>,
      }}>
      {'## Title **bold**\n\n[home](/home) and [site](https://x.io)\n\n---'}
    </Markdown>
  );
  expect(r.root.findByProps({ testID: 'h2' }).findAllByType(Text).length).toBeGreaterThan(1);
  expect(r.root.findByProps({ testID: 'internal' }).props.style).toEqual({ color: 'green' });
  expect(r.root.findAll((n) => n.props.accessibilityRole === 'link').length).toBeGreaterThan(0);
  expect(r.root.findAllByProps({ testID: 'wrapped' }).length).toBeGreaterThan(0);
  expect(JSON.stringify(r.toJSON())).toContain('home');
});

test('onLinkLongPress gets the address', () => {
  const held: string[] = [];
  const r = render(
    <Markdown streaming={false} onLinkLongPress={(href) => held.push(href)}>
      [site](https://x.io)
    </Markdown>
  );
  act(() => r.root.findAll((n) => n.props.accessibilityRole === 'link')[0].props.onLongPress());
  expect(held).toEqual(['https://x.io']);
});

test('with onLinkLongPress, text holding a link is not selectable, so iOS shows no Copy bubble', () => {
  const selectable = (props: object) =>
    render(
      <Markdown streaming={false} {...props}>
        {'[site](https://x.io) here\n\nplain'}
      </Markdown>
    )
      .root.findAllByType(Text)
      .filter((t) => typeof t.props.selectable === 'boolean')
      .map((t) => t.props.selectable);
  expect(selectable({})).toEqual([true, true]);
  expect(selectable({ onLinkLongPress: () => {} })).toEqual([false, true]);
});

test('pre-parsed blocks are drawn as given, and children is ignored', () => {
  const { blocks } = parse('# From the server', { streaming: false });
  const r = render(<Markdown blocks={blocks}>ignored</Markdown>);
  const json = JSON.stringify(r.toJSON());
  expect(json).toContain('From the server');
  expect(json).not.toContain('ignored');
});
