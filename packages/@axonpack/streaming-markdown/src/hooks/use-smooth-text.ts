import { useEffect, useRef, useState } from 'react';

import { newSmoothState, smoothStep, wordFades, type SmoothState } from '../utils/smooth-text.util';

const TICK = 40;
const NONE: number[] = [];

/**
 * Hands `text` back a few words at a time. `fadeMs` keeps a tick running after the last word so
 * the fade can finish. Without `enabled` the text passes straight through.
 */
export function useSmoothText(
  text: string,
  {
    enabled,
    ended,
    rate,
    fadeMs,
  }: { enabled: boolean; ended: boolean; rate: number; fadeMs: number }
) {
  const st = useRef<SmoothState>(null);
  // Text that is already complete when the component mounts is shown whole.
  st.current ??= newSmoothState(Date.now(), ended ? text : '');
  const [, redraw] = useState(0);
  const fades = useRef(NONE);
  const latest = useRef({ text, ended, rate, fadeMs });
  latest.current = { text, ended, rate, fadeMs };

  // One interval for as long as there is something to show or fade. A new text must not restart
  // it: text that arrives more often than a tick would then never see one.
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!enabled || timer.current) return;
    timer.current = setInterval(() => {
      const l = latest.current;
      const now = Date.now();
      const waiting = smoothStep(st.current!, l.text, l.ended, now, l.rate);
      // Drops the words that finished fading, so the tick can stop once nothing is left to do.
      fades.current = wordFades(st.current!, now, l.fadeMs);
      redraw((n) => n + 1);
      if (!waiting && !st.current!.events.length) {
        clearInterval(timer.current!);
        timer.current = null;
      }
    }, TICK);
  }, [enabled, text, ended]);
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
    },
    []
  );

  if (!enabled) return { text, fades: NONE, done: true };
  // Settled after the effect: the shown text is read, not changed, while rendering.
  const s = st.current;
  return {
    text: s.shown,
    fades: fades.current,
    done: s.shown.length === text.length,
  };
}
