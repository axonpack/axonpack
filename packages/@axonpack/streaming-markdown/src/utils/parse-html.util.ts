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
  /<(\/?)([a-z][\w-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/iy;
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

function attrsOf(raw: string, lower: boolean) {
  const attrs: Record<string, string> = {};
  for (const a of raw.matchAll(ATTR))
    attrs[lower ? a[1].toLowerCase() : a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? '');
  return attrs;
}

/** An allowed tag starting at `i`, or undefined. */
export function readTag(src: string, i: number): Tag | undefined {
  TAG.lastIndex = i;
  const m = TAG.exec(src);
  const name = m?.[2].toLowerCase();
  if (!m || !name || !NAMES.includes(name)) return undefined;
  return { name, close: m[1] === '/', attrs: attrsOf(m[3], true), end: i + m[0].length };
}

/**
 * An app's own component tag opening a line, such as `<Chart data="1,2" />`. Names match with case.
 * Event handlers (`on*`), `style` and `children` are dropped here, so they never reach a component.
 */
export function readComponentTag(line: string, names: string[]) {
  const at = line.match(/^ {0,3}</)?.[0].length;
  if (at === undefined) return undefined;
  TAG.lastIndex = at - 1;
  const m = TAG.exec(line);
  if (!m || m[1] || !names.includes(m[2])) return undefined;
  const attrs = attrsOf(m[3], false);
  for (const k of Object.keys(attrs)) if (/^(on|style$|children$)/i.test(k)) delete attrs[k];
  return { name: m[2], attrs, selfClosing: m[4] === '/', length: at - 1 + m[0].length };
}

/**
 * The text inside a block tag opened on `lines[start]` (after its first `openLength` characters),
 * up to the matching closing tag or the end of the text, and the line after it. Tags of the same
 * name nest.
 */
export function tagBody(
  lines: string[],
  start: number,
  name: string,
  openLength: number,
  flags = ''
) {
  const open = new RegExp(`<${name}\\b`, `g${flags}`);
  const close = new RegExp(`</${name}\\s*>`, `g${flags}`);
  let depth = 0;
  let i = start;
  for (; i < lines.length; i += 1) {
    depth += (lines[i].match(open) ?? []).length - (lines[i].match(close) ?? []).length;
    if (depth <= 0) break;
  }
  const body = lines
    .slice(start, i + 1)
    .join('\n')
    .slice(openLength)
    .replace(new RegExp(`</${name}\\s*>[^\\n]*$`, flags), '');
  return { body, next: i + 1 };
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
export function partialTag(rest: string, html: boolean, components: string[] = []): boolean {
  if (html && /^<!-{0,2}$/.test(rest)) return true;
  const m = rest.match(/^<\/?([a-z][\w-]*)(?:\s[^>]*)?$/i);
  if (!m) return false;
  const typed = m[1];
  return (
    components.some((n) => n.startsWith(typed)) ||
    (html && [...NAMES, 'script', 'style'].some((n) => n.startsWith(typed.toLowerCase())))
  );
}

export const size = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
