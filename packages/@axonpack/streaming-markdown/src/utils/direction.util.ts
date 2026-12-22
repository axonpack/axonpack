import { I18nManager, StyleSheet } from 'react-native';

import type { MarkdownStyleSheet } from '../constants/theme.const';
import type { BlockNode } from '../types/markdown.type';

const STRONG = /[A-Za-z\u00c0-\u024f\u0370-\u052f]|([\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc])/;

// The first letter with a direction decides, as browsers do for `dir="auto"`. Code and math are
// skipped, since they read left to right in any language.
function firstStrong(node: unknown): 'ltr' | 'rtl' | undefined {
  if (Array.isArray(node)) {
    for (const n of node) {
      const d = firstStrong(n);
      if (d) return d;
    }
    return undefined;
  }
  if (!node || typeof node !== 'object') return undefined;
  const n = node as Record<string, unknown>;
  if (n.type === 'codeBlock' || n.type === 'mathBlock' || n.type === 'code' || n.type === 'math')
    return undefined;
  if (n.type === 'text' && typeof n.value === 'string') {
    const m = n.value.match(STRONG);
    return m ? (m[1] ? 'rtl' : 'ltr') : undefined;
  }
  for (const v of Object.values(n)) {
    if (v && typeof v === 'object') {
      const d = firstStrong(v);
      if (d) return d;
    }
  }
  return undefined;
}

// Finished blocks are the same objects on every update, so each is read once.
const cache = new WeakMap<BlockNode, 'ltr' | 'rtl'>();

/** The block's direction: `rtl` when its first letter is Hebrew, Arabic or similar. */
export function blockDirection(block: BlockNode): 'ltr' | 'rtl' {
  let d = cache.get(block);
  if (!d) cache.set(block, (d = firstStrong(block) ?? 'ltr'));
  return d;
}

const SIDES = [
  ['marginStart', 'marginEnd'],
  ['paddingStart', 'paddingEnd'],
  ['borderStartWidth', 'borderEndWidth'],
  ['borderStartColor', 'borderEndColor'],
] as const;

/**
 * The style sheet for a block whose direction differs from the app's. On native, Yoga's own
 * `direction` can't be used for this: iOS then draws every right-aligned text on the left. So rows
 * are reversed and start and end swapped here instead. Code keeps its own layout.
 */
export function flipStyles(s: MarkdownStyleSheet, dir: 'ltr' | 'rtl'): MarkdownStyleSheet {
  const out: Record<string, unknown> = {};
  for (const [key, style] of Object.entries(s)) {
    if (key.startsWith('code')) {
      out[key] = style;
      continue;
    }
    const f: Record<string, unknown> = { ...StyleSheet.flatten(style as object) };
    for (const [a, b] of SIDES) if (a in f || b in f) [f[a], f[b]] = [f[b], f[a]];
    if (f.flexDirection === 'row') f.flexDirection = 'row-reverse';
    out[key] = f;
  }
  // `left` and `right` are swapped by React Native in a right-to-left app.
  const right = (dir === 'rtl') !== I18nManager.isRTL;
  out.text = {
    ...(out.text as object),
    writingDirection: dir,
    textAlign: right ? 'right' : 'left',
  };
  return out as MarkdownStyleSheet;
}
