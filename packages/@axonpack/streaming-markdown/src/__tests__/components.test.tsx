import { expect, test } from 'vitest';
import { Text, View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { createParser, parse } from '../utils/parse-blocks.util';
import { parseInline } from '../utils/parse-inline.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const strip = (v: unknown) =>
  JSON.parse(JSON.stringify(v, (k, x) => (k === 'key' ? undefined : x)));
const names = ['Chart', 'Note', 'video'];

test('a tag that opens a line is a component; on*, style and other names are not passed', () => {
  const { blocks } = parse(
    'Intro\n<Chart data="1,2" onPress="x()" style="a" />\n<Note tone=info>\n**Hi**\n</Note>\n<Other />',
    { components: names, streaming: false }
  );
  expect(strip(blocks).map((b: { type: string }) => b.type)).toEqual([
    'paragraph',
    'component',
    'component',
    'paragraph',
  ]);
  expect(strip(blocks[1])).toEqual({
    type: 'component',
    name: 'Chart',
    attrs: { data: '1,2' },
    children: [],
  });
  expect(strip(blocks[2])).toMatchObject({
    name: 'Note',
    attrs: { tone: 'info' },
    children: [{ type: 'paragraph' }],
  });
  // Names match with case.
  expect(parse('<chart />', { components: names }).blocks[0].type).toBe('paragraph');
});

test('while streaming, a half-typed tag shows nothing and an open one already draws', () => {
  const o = { components: names };
  expect(strip(parseInline('<Cha', 'k', true, o))).toEqual([]);
  expect(strip(parseInline('<Chart data="1', 'k', true, o))).toEqual([]);
  expect(parse('<Note>\nstill typ', o).blocks[0].type).toBe('component');
  const doc = 'A\n\n<Chart data="1,2" />\n\n<Note tone="x">\n- **a**\n</Note>\n\nend\n';
  const next = createParser(o);
  for (let n = 1; n <= doc.length; n += 1)
    expect(next(doc.slice(0, n))).toEqual(parse(doc.slice(0, n), o));
});

test('render: props as strings, addresses through the URL rules, markdown as children', () => {
  const seen: Record<string, unknown>[] = [];
  const Chart = (p: Record<string, unknown>) => {
    seen.push(p);
    return <Text>chart</Text>;
  };
  const Note = ({ children }: { children: React.ReactNode }) => (
    <View testID="note">{children}</View>
  );
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(
      <Markdown components={{ Chart, Note, video: Chart }} streaming={false}>
        {
          '<Chart data="1,2" />\n\n<video src="javascript:alert(1)" poster="https://x.io/p.png" />\n\n<Note>\nInside **bold**\n</Note>'
        }
      </Markdown>
    );
  });
  expect(seen[0]).toEqual({ data: '1,2' });
  expect(seen[1]).toEqual({ poster: 'https://x.io/p.png' });
  expect(r.root.findByProps({ testID: 'note' }).findAllByType(Text).length).toBeGreaterThan(0);
  expect(JSON.stringify(r.toJSON())).toContain('Inside');
});
