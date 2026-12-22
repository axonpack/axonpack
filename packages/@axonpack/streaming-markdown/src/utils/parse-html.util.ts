import type { Span } from '../types/markdown.type';
import { decodeEntity } from './decode-entities.util';

/**
 * The raw HTML the `html` extension reads. Only these tags mean anything; any other tag stays as
 * the text it was written as. Only `href`, `src`, `alt`, `title`, `width`, `height` and `open` are
 * ever read, so event handlers and styles have nowhere to go, and every address still passes
 * `safeUrl` when it is drawn.
 */
export const HTML_SPANS: Record<string, Span> = {
  b: 'strong',
  strong: 'strong',
  i: 'em',
  em: 'em',
  s: 'strike',
  del: 'strike',
  strike: 'strike',
  u: 'underline',
  ins: 'underline',
  mark: 'mark',
  sup: 'sup',
  sub: 'sub',
};
const NAMES = [...Object.keys(HTML_SPANS), 'code', 'kbd', 'br', 'a', 'img', 'details', 'summary'];

const TAG =
  /<(\/?)([a-z][a-z0-9]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/iy;
const ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
/** Comments, and script and style with their contents, are dropped whole. */
const DROPPED = /<!--[\s\S]*?(?:-->|$)|<(script|style)\b[\s\S]*?(?:<\/\1\s*>|$)/iy;

export interface Tag {
  name: string;
  close: boolean;
  attrs: Record<string, string>;
  end: number;
}

const decode = (v: string) =>
  v.replace(/&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, (m, body) => decodeEntity(body) ?? m);

/** An allowed tag starting at `i`, or undefined. */
export function readTag(src: string, i: number): Tag | undefined {
  TAG.lastIndex = i;
  const m = TAG.exec(src);
  const name = m?.[2].toLowerCase();
  if (!m || !name || !NAMES.includes(name)) return undefined;
  const attrs: Record<string, string> = {};
  for (const a of m[3].matchAll(ATTR))
    attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
  return { name, close: m[1] === '/', attrs, end: i + m[0].length };
}

/** Where `</name>` starts and ends after `from`, or undefined. */
export function findCloseTag(src: string, from: number, name: string) {
  const m = new RegExp(`</${name}\\s*>`, 'i').exec(src.slice(from));
  return m && { start: from + m.index, end: from + m.index + m[0].length };
}

/** The end of a comment, script or style starting at `i`, which renders nothing. */
export function droppedEnd(src: string, i: number): number | undefined {
  DROPPED.lastIndex = i;
  return DROPPED.exec(src) ? DROPPED.lastIndex : undefined;
}

/**
 * At the end of a growing block, `<su` or `<img src="ht` may still become an allowed tag, and `<scr`
 * a script that is dropped. Either way it shows nothing yet.
 */
export function partialTag(rest: string): boolean {
  if (/^<!-{0,2}$/.test(rest)) return true;
  const m = rest.match(/^<\/?([a-z]+)(?:\s[^>]*)?$/i);
  return Boolean(m && [...NAMES, 'script', 'style'].some((n) => n.startsWith(m[1].toLowerCase())));
}

export const size = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
