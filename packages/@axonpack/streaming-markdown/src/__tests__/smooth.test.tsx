import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown, parse } from '../index';
import type { BlockNode } from '../types/markdown.type';
import { fadeLast } from '../utils/fade-tail.util';
import { newSmoothState, smoothStep } from '../utils/smooth-text.util';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('smoothStep shows whole words only, at the given rate', () => {
  const st = newSmoothState(0);
  // 10 words a second: nothing at 50 ms, one word at 100 ms.
  smoothStep(st, 'one two three four', false, 50, 10);
  expect(st.shown).toBe('');
  smoothStep(st, 'one two three four', false, 100, 10);
  expect(st.shown).toBe('one ');
  // The last word has no space after it yet, so it is held back until the text ends.
  smoothStep(st, 'one two three four', false, 1000, 10);
  expect(st.shown).toBe('one two three ');
  expect(smoothStep(st, 'one two three four', true, 1100, 10)).toBe(false);
  expect(st.shown).toBe('one two three four');
});

test('a long backlog is cleared in about a second', () => {
  const st = newSmoothState(0);
  const text = Array.from({ length: 300 }, (_, i) => `w${i}`).join(' ') + ' ';
  smoothStep(st, text, false, 250, 30);
  smoothStep(st, text, false, 500, 30);
  smoothStep(st, text, false, 750, 30);
  smoothStep(st, text, false, 1000, 30);
  expect(st.shown.length).toBeGreaterThan(text.length * 0.6);
});

test('replaced text is shown as it is', () => {
  const st = newSmoothState(0);
  smoothStep(st, 'alpha beta ', false, 1000, 30);
  smoothStep(st, 'something else entirely ', false, 1001, 30);
  expect(st.shown).toBe('something else entirely ');
});

const text = (r: ReturnType<typeof create>) => JSON.stringify(r.toJSON());

test('smooth shows the text a few words at a time and calls onStreamingEnd once drained', () => {
  const end = vi.fn();
  let r!: ReturnType<typeof create>;
  const md = (src: string, streaming: boolean) => (
    <Markdown smooth={{ rate: 10 }} streaming={streaming} onStreamingEnd={end}>
      {src}
    </Markdown>
  );
  act(() => {
    r = create(md('alpha beta gamma delta ', true));
  });
  expect(text(r)).not.toContain('alpha');
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(text(r)).toContain('alpha');
  expect(text(r)).not.toContain('delta');
  act(() => {
    r.update(md('alpha beta gamma delta', false));
  });
  expect(end).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(text(r)).toContain('delta');
  expect(end).toHaveBeenCalledTimes(1);
});

test('without smooth the text shows at once and onStreamingEnd still fires', () => {
  const end = vi.fn();
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown onStreamingEnd={end}>alpha beta</Markdown>);
  });
  expect(text(r)).toContain('alpha beta');
  act(() => {
    r.update(
      <Markdown streaming={false} onStreamingEnd={end}>
        alpha beta
      </Markdown>
    );
  });
  expect(end).toHaveBeenCalledTimes(1);
});

test('the newest words fade in and the rest of the text is solid', () => {
  const alphas = [0.2, 0.6];
  const out = fadeLast(
    {
      type: 'paragraph',
      key: 'b0',
      children: [{ type: 'text', key: 't', value: 'one two three ' }],
    },
    alphas,
    { text: '#102030', heading: '#000000' }
  );
  const kids = (out as Extract<BlockNode, { type: 'paragraph' }>).children;
  expect(kids.map((k) => ('value' in k ? k.value : ''))).toEqual(['one ', 'two ', 'three ']);
  expect(kids.map((k) => k.type)).toEqual(['text', 'fade', 'fade']);
  expect((kids[2] as { color: string }).color).toBe('rgba(16,32,48,0.20)');
  expect((kids[1] as { color: string }).color).toBe('rgba(16,32,48,0.60)');
});

test('the fade reaches words inside bold and stops at a link', () => {
  const [b] = parse('see [docs](https://a.dev) and **bold words**').blocks;
  const kids = (
    fadeLast(b, [0.5, 0.5, 0.5, 0.5, 0.5], { text: '#111111', heading: '#111111' }) as Extract<
      BlockNode,
      { type: 'paragraph' }
    >
  ).children;
  const strong = kids.find((k) => k.type === 'strong') as { children: { type: string }[] };
  expect(strong.children.map((c) => c.type)).toEqual(['fade', 'fade']);
  // The link is not faded and nothing before it is.
  expect(kids.some((k) => k.type === 'link')).toBe(true);
  expect(kids.filter((k) => k.type === 'fade').length).toBe(1);
});

test('smooth draws the newest words with a lighter colour, then settles', () => {
  let r!: ReturnType<typeof create>;
  act(() => {
    r = create(<Markdown smooth={{ rate: 10, fade: 400 }}>{'alpha beta gamma '}</Markdown>);
  });
  act(() => {
    vi.advanceTimersByTime(120);
  });
  expect(text(r)).toContain('rgba(');
  act(() => {
    vi.advanceTimersByTime(3000);
  });
  expect(text(r)).not.toContain('rgba(');
});

test('Reduce Motion turns the fade off but keeps the pace', async () => {
  const { AccessibilityInfo } = await import('react-native');
  vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  let r!: ReturnType<typeof create>;
  await act(async () => {
    r = create(<Markdown smooth={{ rate: 10, fade: 400 }}>alpha beta gamma </Markdown>);
  });
  await act(async () => {
    vi.advanceTimersByTime(120);
  });
  expect(text(r)).toContain('alpha');
  expect(text(r)).not.toContain('gamma');
  expect(text(r)).not.toContain('rgba(');
});

test('text that arrives faster than a tick still gets paced out', () => {
  let r!: ReturnType<typeof create>;
  const md = (n: number) => (
    <Markdown smooth={{ rate: 100, fade: false }}>
      {Array.from({ length: n }, (_, i) => `w${i}`).join(' ') + ' '}
    </Markdown>
  );
  act(() => {
    r = create(md(1));
  });
  // A new chunk every 20 ms, half a tick: restarting the timer each time would show nothing.
  for (let n = 2; n <= 30; n++)
    act(() => {
      vi.advanceTimersByTime(20);
      r.update(md(n));
    });
  expect(text(r)).toContain('w5');
});
