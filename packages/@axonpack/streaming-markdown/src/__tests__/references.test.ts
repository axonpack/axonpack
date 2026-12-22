import { expect, test } from 'vitest';

import { createParser, parse } from '../utils/parse-blocks.util';
import { collectRefs } from '../utils/parse-refs.util';

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const inline = (src: string) => strip((parse(src, { streaming: false }).blocks[0] as any).children);

const DEFS = '\n\n[Docs]: https://x.io/docs "The docs"\n[logo]: <https://x.io/l.png>';

test('collectRefs reads definitions, without case, skipping code fences and footnotes', () => {
  expect(collectRefs('[A  b]: /a "t"\n```\n[c]: /c\n```\n[^1]: note\n[a b]: /other')).toEqual({
    'a b': { href: '/a', title: 't' },
  });
});

test('full, collapsed and shortcut references become links; definitions render nothing', () => {
  const r = parse(`[read][docs], [Docs][] and [docs].${DEFS}`, { streaming: false });
  expect(r.blocks).toHaveLength(1);
  const links = (r.blocks[0] as any).children.filter((n: any) => n.type === 'link');
  expect(links.map((l: any) => [l.href, l.children[0].value])).toEqual([
    ['https://x.io/docs', 'read'],
    ['https://x.io/docs', 'Docs'],
    ['https://x.io/docs', 'docs'],
  ]);
});

test('an image reference, an unknown label, and a blocked scheme', () => {
  expect(inline(`![a logo][logo]${DEFS}`)).toEqual([
    { type: 'image', src: 'https://x.io/l.png', alt: 'a logo' },
  ]);
  expect(inline('[nope][missing] [also]')).toEqual([
    { type: 'text', value: '[nope][missing] [also]' },
  ]);
  // oxlint-disable-next-line no-script-url
  expect(JSON.stringify(inline('[x][bad]\n\n[bad]: javascript:alert(1)'))).not.toContain('"link"');
});

test('a half-typed reference shows its label while streaming', () => {
  expect(strip((parse('see [docs][do').blocks[0] as any).children)).toEqual([
    { type: 'text', value: 'see ' },
    { type: 'text', value: 'docs' },
  ]);
});

test('a definition arriving after its link turns the link on, incrementally too', () => {
  const doc = `First [docs][d] here.\n\nMore text.\n\n[d]: https://x.io\n`;
  const next = createParser();
  for (let n = 1; n <= doc.length; n += 1)
    expect(next(doc.slice(0, n))).toEqual(parse(doc.slice(0, n)));
  expect(JSON.stringify(parse(doc).blocks[0])).toContain('"link"');
});

test('footnote references and definitions, with indented continuation', () => {
  const r = parse(
    'Text[^1] and[^note].\n\n[^1]: First.\n[^note]: Second\n  still second.\n\n  New para.',
    {
      streaming: false,
    }
  );
  expect(strip(r.blocks[0]).children.filter((n: any) => n.type === 'footnoteRef')).toEqual([
    { type: 'footnoteRef', label: '1' },
    { type: 'footnoteRef', label: 'note' },
  ]);
  expect(r.blocks.slice(1).map((b: any) => [b.type, b.label, b.children.length])).toEqual([
    ['footnote', '1', 1],
    ['footnote', 'note', 2],
  ]);
});
