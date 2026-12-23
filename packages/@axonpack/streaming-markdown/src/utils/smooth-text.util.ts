/** How much of the text is shown, and when each word arrived. */
export interface SmoothState {
  /** The text shown so far, always a prefix of the text received. */
  shown: string;
  /** A fraction of a word owed from the last tick. */
  carry: number;
  /** When the last tick ran, in ms. */
  last: number;
  /** Words shown per tick, newest last, kept for the fade. */
  events: { t: number; words: number }[];
}

export const newSmoothState = (now: number, shown = ''): SmoothState => ({
  shown,
  carry: 0,
  last: now,
  events: [],
});

// A word is shown once the space after it has arrived, so a half-typed word never shows. When the
// text has ended, a last word with nothing after it counts too.
const word = (ended: boolean) => (ended ? /\s*\S+(?:\s+|$)/y : /\s*\S+\s+/y);

const wordsIn = (text: string, ended: boolean) => {
  let n = 0;
  for (const _ of text.matchAll(ended ? /\S+(?:\s+|$)/g : /\S+\s+/g)) n++;
  return n;
};

/**
 * Moves the shown text towards `text` by the words `rate` allows since the last tick. A backlog
 * longer than one second of reading is cleared in about a second, so the text never falls far
 * behind. Changes `st` and returns whether any text is still waiting.
 */
export function smoothStep(
  st: SmoothState,
  text: string,
  ended: boolean,
  now: number,
  rate: number
): boolean {
  // Text that was replaced, not extended, can't be paced: show it as it is.
  if (!text.startsWith(st.shown)) {
    st.shown = text;
    st.events = [];
  }
  const dt = Math.min(now - st.last, 250);
  st.last = now;
  const rest = text.slice(st.shown.length);
  const backlog = wordsIn(rest, ended);
  if (!backlog) {
    st.carry = 0;
    // Only spaces are left after the last word.
    if (ended && rest) st.shown = text;
    return st.shown.length < text.length && ended;
  }
  st.carry += (Math.max(rate, backlog) * dt) / 1000;
  const n = Math.min(Math.floor(st.carry), backlog);
  if (n) {
    st.carry -= n;
    const re = word(ended);
    let end = st.shown.length;
    for (let i = 0; i < n; i++) {
      re.lastIndex = end;
      end += re.exec(text)![0].length;
    }
    st.shown = text.slice(0, end);
    st.events.push({ t: now, words: n });
  }
  return st.shown.length < text.length;
}

/** Opacity of each word from the end of the text, newest first: 0 on arrival, 1 after `ms`. */
export function wordFades(st: SmoothState, now: number, ms: number): number[] {
  while (st.events.length && now - st.events[0].t >= ms) st.events.shift();
  const out: number[] = [];
  for (let i = st.events.length - 1; i >= 0; i--) {
    const { t, words } = st.events[i];
    const a = 0.15 + (0.85 * (now - t)) / ms;
    for (let w = 0; w < words; w++) out.push(a);
  }
  return out;
}
