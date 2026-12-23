import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, create } from 'react-test-renderer';

import { Markdown } from '../index';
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
