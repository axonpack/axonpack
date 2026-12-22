import { afterEach, expect, test, vi } from 'vitest';
import { View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { svgRatio } from '../utils/svg.util';

const svg = vi.hoisted(() => ({ SvgXml: undefined as unknown }));
vi.mock('../utils/svg.util', async (original) => ({
  ...(await original<object>()),
  get SvgXml() {
    return svg.SvgXml;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const XML = '<svg viewBox="0 0 200 100"><rect width="200" height="100"/></svg>';

const render = async (props = {}) => {
  let r!: ReturnType<typeof create>;
  await act(async () => {
    r = create(
      <Markdown streaming={false} {...props}>
        ![logo](https://x.io/logo.svg)
      </Markdown>
    );
  });
  // Lay the image box out at 300 wide, as onLayout would.
  const box = r.root.findAll((n) => typeof n.props.onLayout === 'function' && n.type === View)[0];
  await act(async () => box.props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  await act(async () => {});
  return r.root;
};

afterEach(() => {
  svg.SvgXml = undefined;
  vi.unstubAllGlobals();
});

test('svgRatio reads the viewBox, then width and height', () => {
  expect(svgRatio(XML)).toBe(2);
  expect(svgRatio('<svg width="30" height="10">')).toBe(3);
  expect(svgRatio('<svg>')).toBeUndefined();
});

test('with react-native-svg, the file is fetched with the headers and drawn at its ratio', async () => {
  const Fake = vi.fn((_props: object) => null);
  svg.SvgXml = Fake;
  const fetch = vi.fn(async () => ({ ok: true, text: async () => XML }));
  vi.stubGlobal('fetch', fetch);
  await render({ imageHeaders: { A: '1' } });
  expect(fetch).toHaveBeenCalledWith('https://x.io/logo.svg', { headers: { A: '1' } });
  expect(Fake.mock.lastCall![0]).toMatchObject({ xml: XML, width: 300, height: 150 });
});

test('without react-native-svg, an SVG is a link to the file', async () => {
  const onLinkPress = vi.fn();
  const link = (await render({ onLinkPress })).findByProps({ accessibilityRole: 'link' });
  link.props.onPress();
  expect(onLinkPress).toHaveBeenCalledWith('https://x.io/logo.svg');
});
