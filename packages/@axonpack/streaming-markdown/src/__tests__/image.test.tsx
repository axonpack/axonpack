import { expect, test, vi } from 'vitest';
import { Image, Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parseInline } from '../utils/parse-inline.util';
import { safeUrl } from '../utils/safe-url.util';

// react-native-web's Image needs a browser to load from. The props are what's under test.
vi.mock('react-native', async (original) => ({
  ...(await original<object>()),
  Image: function Image() {
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const render = async (src: string, props = {}) => {
  let r!: ReturnType<typeof create>;
  await act(async () => {
    r = create(
      <Markdown colorScheme="light" streaming={false} {...props}>
        {src}
      </Markdown>
    );
  });
  return r.root;
};
const sources = (root: Awaited<ReturnType<typeof render>>) =>
  root.findAllByType(Image).map((i) => i.props.source);

test('an image with a title and a size', () => {
  expect(parseInline('![a *b*](https://x.io/y.png "t" =100x50)', 'k')).toMatchObject([
    { type: 'image', src: 'https://x.io/y.png', alt: 'a b', title: 't', width: 100, height: 50 },
  ]);
});

test('safeUrl: schemes, relative addresses, the base and the allowlist', () => {
  const none = {};
  // oxlint-disable-next-line no-script-url
  expect(safeUrl('javascript:alert(1)', 'image', none)).toBeUndefined();
  expect(safeUrl('data:image/png;base64,xx', 'image', none)).toBeUndefined();
  expect(safeUrl('mailto:a@b.c', 'image', none)).toBeUndefined();
  expect(safeUrl('mailto:a@b.c', 'link', none)).toBe('mailto:a@b.c');
  expect(safeUrl('/a.png', 'image', none)).toBeUndefined();
  expect(safeUrl('/docs', 'link', none)).toBe('/docs');
  const baseUrl = 'https://cdn.io/img/post/';
  expect(safeUrl('a.png', 'image', { baseUrl })).toBe('https://cdn.io/img/post/a.png');
  expect(safeUrl('/a.png', 'image', { baseUrl })).toBe('https://cdn.io/a.png');
  expect(safeUrl('//o.io/a.png', 'image', { baseUrl })).toBe('https://o.io/a.png');
  const allowUrl = (u: string) => u.startsWith('https://cdn.io/');
  expect(safeUrl('https://evil.io/a.png', 'image', { allowUrl })).toBeUndefined();
  expect(safeUrl('https://cdn.io/a.png', 'image', { allowUrl })).toBe('https://cdn.io/a.png');
});

test('an image renders as an Image with its alt as the label, between text runs', async () => {
  const root = await render('Look: ![cat](https://x.io/cat.png) nice');
  const [img] = root.findAllByType(Image);
  expect(img.props.source).toEqual({ uri: 'https://x.io/cat.png', headers: {} });
  expect(img.props.accessibilityLabel).toBe('cat');
  const flat = (n: any): string =>
    []
      .concat(n.children)
      .map((c: any) => (typeof c === 'string' ? c : flat(c)))
      .join('');
  const texts = root.findAllByType(Text).map(flat);
  expect(texts).toEqual(expect.arrayContaining(['Look: ', 'nice']));
});

test('a blocked image shows its alt text and loads nothing', async () => {
  const root = await render('![pic](data:image/png;base64,xx) ![x](javascript:alert(1))');
  expect(sources(root)).toEqual([]);
  expect(root.findAllByType(Text).map((t) => t.props.children)).toContain('pic');
});

test('baseUrl, headers, and an async resolver that wins when it answers', async () => {
  expect(
    sources(await render('![a](a.png)', { baseUrl: 'https://cdn.io/', imageHeaders: { A: '1' } }))
  ).toEqual([{ uri: 'https://cdn.io/a.png', headers: { A: '1' } }]);
  const resolveImage = vi.fn(async (src: string) =>
    src === 'local' ? { uri: 'file:///cache/a.png', headers: { B: '2' } } : undefined
  );
  const root = await render('![a](local)\n\n![b](https://x.io/b.png)', {
    resolveImage,
    imageHeaders: { A: '1' },
  });
  expect(sources(root)).toEqual([
    { uri: 'file:///cache/a.png', headers: { A: '1', B: '2' } },
    { uri: 'https://x.io/b.png', headers: { A: '1' } },
  ]);
});

test('allowUrl drops links and images it turns down, keeping the words', async () => {
  const allowUrl = (u: string) => u.includes('good');
  const root = await render(
    '[bad](https://bad.io) [ok](https://good.io) ![i](https://bad.io/i.png)',
    {
      allowUrl,
    }
  );
  expect(root.findAllByProps({ accessibilityRole: 'link' })).toHaveLength(1);
  expect(sources(root)).toEqual([]);
});
