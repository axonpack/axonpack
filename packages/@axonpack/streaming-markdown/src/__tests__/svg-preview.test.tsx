import { expect, test, vi } from 'vitest';
import { View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { sanitizeSvg } from '../utils/svg.util';

const svg = vi.hoisted(() => ({ SvgXml: undefined as unknown }));
vi.mock('../utils/svg.util', async (original) => ({
  ...(await original<object>()),
  get SvgXml() {
    return svg.SvgXml;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FENCE = '```svg\n<svg viewBox="0 0 200 100"><rect width="200" height="100"/></svg>\n```';
const FakeSvg = (p: { xml: string; width: number; height: number }) => <View testID="svg" {...p} />;

const render = (text: string, props = {}) => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown allowSvgPreview {...props}>
        {text}
      </Markdown>
    );
  });
  const box = r.root.findAll((n) => typeof n.props.onLayout === 'function' && n.type === View)[0];
  if (box) act(() => box.props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  return r;
};

test('sanitizeSvg drops script, style, foreignObject and handlers, and checks links', () => {
  const dirty =
    '<svg onload="x()"><script>evil()</script><style>*{}</style><foreignObject><div/><iframe/></foreignObject>' +
    '<a href="javascript:alert(1)"><use xlink:href="#dot"/></a><image href="https://x.io/a.png"/><rect ONCLICK=\'y\'/></svg>';
  const clean = sanitizeSvg(dirty, {});
  expect(clean).not.toMatch(/script|style|foreignObject|iframe|onload|onclick|javascript/i);
  expect(clean).toContain('xlink:href="#dot"');
  expect(clean).toContain('href="https://x.io/a.png"');
  expect(sanitizeSvg('<svg><script>a', {})).toBe('<svg>');
});

test('sanitizeSvg drops style attributes, animation elements, and images allowUrl refuses', () => {
  const dirty =
    '<svg><rect style="fill:url(https://evil.com)"/><a><set attributeName="href" to="javascript:x"/></a>' +
    '<animate values="javascript:x"></animate><animateMotion/><animateTransform/>' +
    '<image href="https://evil.com/t.png"/><image href="https://ok.io/a.png"/></svg>';
  const clean = sanitizeSvg(dirty, { allowUrl: (url) => url.startsWith('https://ok.io/') });
  expect(clean).not.toMatch(/style|evil|javascript|<set|<animate/i);
  expect(clean).toContain('href="https://ok.io/a.png"');
});

test('a finished svg fence draws at the column width, and Code switches back', () => {
  svg.SvgXml = FakeSvg;
  const r = render(FENCE, { streaming: false });
  const drawn = r.root.findByProps({ testID: 'svg' });
  expect(drawn.props).toMatchObject({ width: 300, height: 150 });
  act(() => r.root.findByProps({ accessibilityLabel: 'Show the code' }).props.onPress());
  expect(r.root.findAllByProps({ testID: 'svg' })).toHaveLength(0);
  expect(JSON.stringify(r.toJSON())).toContain('viewBox');
});

test('stays code while streaming, when off, or without react-native-svg', () => {
  svg.SvgXml = FakeSvg;
  expect(render(FENCE.slice(0, -3)).root.findAllByProps({ testID: 'svg' })).toHaveLength(0);
  expect(
    render(FENCE, { allowSvgPreview: false, streaming: false }).root.findAllByProps({
      testID: 'svg',
    })
  ).toHaveLength(0);
  svg.SvgXml = undefined;
  const r = render(FENCE, { streaming: false });
  expect(r.root.findAllByProps({ accessibilityLabel: 'Show the code' })).toHaveLength(0);
});

test('a missing viewBox is added from a plain width and height; an existing one is kept', () => {
  const rules = {};
  expect(sanitizeSvg('<svg width="200" height="150px"><g/></svg>', rules)).toContain(
    '<svg viewBox="0 0 200 150" width="200" height="150px">'
  );
  const boxed = '<svg width="200" height="200" viewBox="0 0 10 10"><g/></svg>';
  expect(sanitizeSvg(boxed, rules)).toBe(boxed);
  expect(sanitizeSvg('<svg width="50%" height="50%"/>', rules)).not.toContain('viewBox');
});

test('an svg that does not parse falls back to the code without logging', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  svg.SvgXml = ({ onError }: { onError?: () => void }) => {
    onError?.();
    return null;
  };
  const r = render('```svg\n<svg view box="0 0 200 100"></svg>\n```', { streaming: false });
  await act(async () => {});
  expect(JSON.stringify(r.toJSON())).toContain('view box');
  expect(r.root.findAllByProps({ accessibilityLabel: 'Show the picture' })).toHaveLength(0);
  expect(r.root.findAllByProps({ accessibilityLabel: 'Show the code' })).toHaveLength(0);
  // The renderer's own deprecation notice is not ours.
  expect(log.mock.calls.filter((c) => !String(c[0]).includes('deprecated'))).toEqual([]);
  log.mockRestore();
});

test('a partial svg stays code while the fence is open, then the finished one previews', async () => {
  svg.SvgXml = ({ xml, onError }: { xml: string; onError?: () => void }) => {
    if (!xml.includes('</svg>')) onError?.();
    return <View testID="svg" />;
  };
  let r!: ReturnType<typeof create>;
  const md = (text: string) => (
    <Markdown allowSvgPreview streaming>
      {text}
    </Markdown>
  );
  act(() => {
    r = create(md('```svg\n<svg viewBox="0 0 2 2"><rect wid'));
  });
  await act(async () => {});
  expect(r.root.findAllByProps({ testID: 'svg' })).toHaveLength(0);
  act(() => r.update(md(FENCE)));
  const box = r.root.findAll((n) => typeof n.props.onLayout === 'function' && n.type === View)[0];
  act(() => box.props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  await act(async () => {});
  expect(r.root.findAllByProps({ testID: 'svg' })).toHaveLength(1);
});
