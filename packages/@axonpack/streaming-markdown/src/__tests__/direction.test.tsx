import { expect, test } from 'vitest';
import { StyleSheet, View } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
import { parse } from '../utils/parse-blocks.util';
import { createStyles, LIGHT_PALETTE } from '../constants/theme.const';
import { blockDirection, flipStyles } from '../utils/direction.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

test('the first letter with a direction decides, skipping code and numbers', () => {
  const dirs = (src: string) => parse(src).blocks.map(blockDirection);
  expect(dirs('Hello\n\nשלום עולם\n\n**مرحبا** world\n\n12 مرحبا')).toEqual([
    'ltr',
    'rtl',
    'rtl',
    'rtl',
  ]);
  expect(dirs('`code` שלום\n\n- مرحبا\n- b\n\n```\nשלום\n```\n\n123')).toEqual([
    'rtl',
    'rtl',
    'ltr',
    'ltr',
  ]);
});

test('direction sets dir on a View around each block, and nothing without it', () => {
  const dirs = (props: object) => {
    let r!: ReturnType<typeof create>;
    act(() => {
      r = create(
        <Markdown streaming={false} {...props}>
          {'Hello\n\nשלום'}
        </Markdown>
      );
    });
    return r.root
      .findAllByType(View)
      .map((v) => v.props.dir)
      .filter(Boolean);
  };
  expect(dirs({})).toEqual([]);
  expect(dirs({ direction: 'auto' })).toEqual(['ltr', 'rtl']);
  expect(dirs({ direction: 'rtl' })).toEqual(['rtl', 'rtl']);
});

test('a flipped sheet reverses rows, swaps start and end, aligns text, and leaves code alone', () => {
  const s = createStyles(LIGHT_PALETTE);
  const f = flipStyles(s, 'rtl');
  expect(StyleSheet.flatten(f.listItem)?.flexDirection).toBe('row-reverse');
  expect(StyleSheet.flatten(f.listMarker)).toMatchObject({ marginStart: 8, marginEnd: undefined });
  expect(StyleSheet.flatten(f.blockquote)).toMatchObject({ borderEndWidth: 3, paddingEnd: 12 });
  expect(StyleSheet.flatten(f.text)).toMatchObject({ textAlign: 'right', writingDirection: 'rtl' });
  expect(f.codeHeader).toBe(s.codeHeader);
});
