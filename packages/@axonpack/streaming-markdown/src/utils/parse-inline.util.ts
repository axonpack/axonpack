/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import { EMOJI } from '../constants/emoji.const';
import type {
  Extension,
  InlineNode,
  InlineOptions,
  InlinePlugin,
  LinkRefs,
  Span,
} from '../types/markdown.type';
import { decodeEntity } from './decode-entities.util';
import { linkKind } from './link-kind.util';
import {
  droppedEnd,
  findCloseTag,
  HTML_SPANS,
  partialTag,
  readTag,
  size,
  type Tag,
} from './parse-html.util';
import { inlineMath } from './parse-math.util';
import { refLabel } from './parse-refs.util';

/**
 * Inline parser: emphasis, code spans, links, autolinks, strikethrough, escapes and entities.
 *
 * Streaming rule: in the last block of a document that is still arriving (`heal`), an opening
 * delimiter with no closer styles the text to the end of the block, so `**bo` shows bold `bo`
 * instead of raw markers. A half-typed link shows its label, a half-typed image shows nothing, and
 * a URL touching the end stays text, because it may still be growing. Healing never makes a link
 * from a partial destination. Everywhere else (finished blocks, a finished document) an opener
 * with no closer is literal text.
 */

interface Ctx {
  /** Key prefix taken from the containing block. */
  prefix: string;
  n: number;
  /** Links don't nest, so a link's label gets no autolinks. */
  inLink: boolean;
  /** Unclosed markers style the rest of the text. Off inside a span that did close. */
  heal: boolean;
  opts: InlineOptions;
}

/** Longest first so `**` wins over `*`. The third entry is the extension that turns it on. */
const DELIMS: [string, Span, Extension?][] = [
  ['***', 'strong'],
  ['**', 'strong'],
  ['__', 'strong'],
  ['~~', 'strike'],
  ['++', 'underline', 'underline'],
  ['==', 'mark', 'highlight'],
  ['||', 'spoiler', 'spoiler'],
  ['*', 'em'],
  ['_', 'em'],
  ['^', 'sup', 'superscript'],
  ['~', 'sub', 'subscript'],
];

const key = (ctx: Ctx, kind: string) => `${ctx.prefix}:${kind}${ctx.n++}`;

const ESCAPABLE = /[!-/:-@[-`{-~]/;
const BARE_URL = /https?:\/\/[^\s<>"']+/y;
const ANGLE_URL = /<([a-z][a-z0-9+.-]{1,31}:[^\s<>]*)>/iy;
const SHORTCODE = /:([a-z0-9_+-]+):/y;
const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/iy;

/** Find `delim`, or -1. A backslash escapes the next character. */
function findClose(src: string, from: number, delim: string): number {
  let i = from;
  while (i <= src.length - delim.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src.startsWith(delim, i)) return i;
    i += 1;
  }
  return -1;
}

/** Find the `)` that closes a link destination, counting nested pairs like `a_(b)`. */
function findParenClose(src: string, from: number): number {
  let depth = 0;
  for (let i = from; i < src.length; i += 1) {
    if (src[i] === '\\') i += 1;
    else if (src[i] === '(') depth += 1;
    else if (src[i] === ')') {
      if (depth === 0) return i;
      depth -= 1;
    }
  }
  return -1;
}

/**
 * Find the closer for emphasis. It must follow a non-space character, and a single `*` or `_`
 * skips over longer runs so `*a **b** c*` closes at the last star.
 */
function findEmphasisClose(src: string, from: number, delim: string): number {
  let i = from;
  while (i <= src.length - delim.length) {
    const c = src[i];
    if (c === '\\') {
      i += 2;
      continue;
    }
    if (c === '`') {
      const end = src.indexOf('`', i + 1);
      if (end !== -1) {
        i = end + 1;
        continue;
      }
    }
    if (src.startsWith(delim, i)) {
      if (delim.length === 1 && src[i + 1] === delim) {
        while (src[i] === delim) i += 1;
        continue;
      }
      const spaced = i === from || /\s/.test(src[i - 1]);
      const after = src[i + delim.length];
      const wordBound = delim[0] === '_' && after !== undefined && /\w/.test(after);
      if (!spaced && !wordBound) return i;
    }
    i += 1;
  }
  return -1;
}

/** Trailing punctuation is not part of a bare URL, and neither is an unmatched `)`. */
function trimUrl(url: string): string {
  let out = url;
  while (out) {
    const last = out[out.length - 1];
    const unmatchedParen = last === ')' && out.split(')').length > out.split('(').length;
    if (!/[.,:;!?'"*_~]/.test(last) && !unmatchedParen) break;
    out = out.slice(0, -1);
  }
  return out;
}

/** `<url> "title" =200x100`: the address, then an optional title and an optional size. */
function destination(raw: string) {
  let d = raw.trim();
  const size = d.match(/\s+=(\d*)x(\d*)$/);
  if (size) d = d.slice(0, size.index);
  const title = d.match(/\s+(?:"([^"]*)"|'([^']*)')$/);
  if (title) d = d.slice(0, title.index);
  return {
    href: d.replace(/^<(.*)>$/, '$1'),
    ...(title && { title: title[1] ?? title[2] }),
    ...(size?.[1] && { width: Number(size[1]) }),
    ...(size?.[2] && { height: Number(size[2]) }),
  };
}

/** Dashes, ellipses and symbols. Quotes are done in the walk, where the text before is known. */
const typographer = (text: string) =>
  text
    .replace(/---/g, '\u2014')
    .replace(/--/g, '\u2013')
    .replace(/\.\.\./g, '\u2026')
    .replace(/\(c\)/gi, '\u00a9')
    .replace(/\(r\)/gi, '\u00ae')
    .replace(/\(tm\)/gi, '\u2122')
    .replace(/\+-/g, '\u00b1');

export function parseInline(
  src: string,
  prefix: string,
  heal = false,
  opts: InlineOptions = {}
): InlineNode[] {
  return walk(src, { prefix, n: 0, inLink: false, heal, opts });
}

/**
 * The definition a `[label]`, `[label][]` or `[label][id]` points at, and where the reference ends.
 * `labelEnd` is the index of the label's `]`.
 */
function reference(src: string, from: number, labelEnd: number, refs: LinkRefs = {}) {
  const label = src.slice(from, labelEnd);
  if (src[labelEnd + 1] === '[') {
    const idEnd = findClose(src, labelEnd + 2, ']');
    if (idEnd === -1) return undefined;
    const ref = refs[refLabel(src.slice(labelEnd + 2, idEnd) || label)];
    return ref && { ref, end: idEnd + 1 };
  }
  const ref = refs[refLabel(label)];
  return ref && { ref, end: labelEnd + 1 };
}

/**
 * One allowed HTML tag, from the `html` extension. Returns where parsing goes on. A tag that is
 * never closed runs to the end of the text, the way a browser treats it, so a block looks the same
 * while it streams and after.
 */
function html(
  tag: Tag,
  src: string,
  ctx: Ctx,
  out: InlineNode[],
  flush: () => void,
  pushLink: (href: string, label: string) => void
): number {
  const { name, attrs } = tag;
  // A stray closing tag, or a block tag inside a paragraph, is dropped.
  if (tag.close || name === 'details' || name === 'summary') return tag.end;
  flush();
  if (name === 'br') {
    out.push({ type: 'break', key: key(ctx, 'br') });
    return tag.end;
  }
  if (name === 'img') {
    if (attrs.src)
      out.push({
        type: 'image',
        key: key(ctx, 'img'),
        src: attrs.src,
        alt: attrs.alt ?? '',
        ...(attrs.title && { title: attrs.title }),
        ...(size(attrs.width) && { width: size(attrs.width) }),
        ...(size(attrs.height) && { height: size(attrs.height) }),
      });
    return tag.end;
  }
  const close = findCloseTag(src, tag.end, name);
  const inner = src.slice(tag.end, close?.start ?? src.length);
  const end = close?.end ?? src.length;
  if (name === 'code' || name === 'kbd') {
    const value = inner.replace(/<[^>]*>/g, '');
    if (value) out.push({ type: 'code', key: key(ctx, 'c'), value });
  } else if (name === 'a') {
    if (attrs.href && !ctx.inLink) pushLink(attrs.href, inner);
    else out.push(...walk(inner, { ...ctx, prefix: `${ctx.prefix}:x${ctx.n++}`, n: 0 }));
  } else {
    const k = key(ctx, 'h');
    const children = walk(inner, { ...ctx, prefix: k, n: 0, heal: ctx.heal && !close });
    out.push({ type: HTML_SPANS[name], key: k, children });
  }
  return end;
}

const sticky = new WeakMap<RegExp, RegExp>();
/** The plugin whose pattern matches at `i`, and its match. */
function plugin(src: string, i: number, plugins: InlinePlugin[]) {
  for (const p of plugins) {
    let re = sticky.get(p.pattern);
    if (!re) {
      re = new RegExp(p.pattern.source, p.pattern.flags.replace(/[gy]/g, '') + 'y');
      sticky.set(p.pattern, re);
    }
    re.lastIndex = i;
    const m = re.exec(src);
    if (m?.[0]) return { p, m };
  }
  return undefined;
}

function walk(src: string, ctx: Ctx): InlineNode[] {
  const out: InlineNode[] = [];
  let text = '';

  const smart = ctx.opts.extensions?.includes('typographer');
  const flush = () => {
    if (text) {
      out.push({ type: 'text', key: key(ctx, 't'), value: smart ? typographer(text) : text });
      text = '';
    }
  };
  const pushLink = (href: string, label: string) => {
    // A blocked scheme keeps its label as plain text, so the reader still sees what was written.
    if (linkKind(href) === 'blocked') {
      flush();
      out.push(...walk(label, { ...ctx, prefix: `${ctx.prefix}:x${ctx.n++}`, n: 0, heal: false }));
      return;
    }
    flush();
    const k = key(ctx, 'a');
    out.push({
      type: 'link',
      key: k,
      href,
      children: walk(label, { ...ctx, prefix: k, n: 0, inLink: true, heal: false }),
    });
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (
      (ch === '$' || (ch === '\\' && src[i + 1] === '(')) &&
      ctx.opts.extensions?.includes('math')
    ) {
      const math = inlineMath(src, i, ctx.heal);
      if (math) {
        flush();
        out.push({ type: 'math', key: key(ctx, 'm'), value: math.value });
        i = math.end;
        continue;
      }
    }

    if (ch === '\\' && i + 1 < src.length) {
      const next = src[i + 1];
      if (next === '\n') {
        text = text.replace(/ +$/, '');
        flush();
        out.push({ type: 'break', key: key(ctx, 'br') });
        i += 2;
      } else if (ESCAPABLE.test(next)) {
        text += next;
        i += 2;
      } else {
        text += ch;
        i += 1;
      }
      continue;
    }

    // A single newline is a line break, not a space: chat replies use it on purpose.
    if (ch === '\n') {
      text = text.replace(/ +$/, '');
      flush();
      out.push({ type: 'break', key: key(ctx, 'br') });
      i += 1;
      continue;
    }

    // Curly quotes: opening at the start or after a space or bracket, closing anywhere else.
    if (smart && (ch === '"' || ch === "'")) {
      const opening = i === 0 || /[\s([{\u2013\u2014]/.test(src[i - 1]);
      text += ch === '"' ? (opening ? '\u201c' : '\u201d') : opening ? '\u2018' : '\u2019';
      i += 1;
      continue;
    }

    if (ch === ':' && ctx.opts.extensions?.includes('emoji')) {
      SHORTCODE.lastIndex = i;
      const m = SHORTCODE.exec(src);
      const emoji = m && EMOJI[m[1]];
      if (emoji) {
        text += emoji;
        i += m![0].length;
        continue;
      }
    }

    if (ch === '&') {
      ENTITY.lastIndex = i;
      const m = ENTITY.exec(src);
      const decoded = m && decodeEntity(m[1]);
      if (m && decoded) {
        text += decoded;
        i += m[0].length;
        continue;
      }
    }

    // Code span: a run of backticks closes at the next run of the same length.
    if (ch === '`') {
      let n = 1;
      while (src[i + n] === '`') n += 1;
      const fence = '`'.repeat(n);
      let close = src.indexOf(fence, i + n);
      while (close !== -1 && src[close + n] === '`') close = src.indexOf(fence, close + n + 1);
      if (close === -1) {
        if (ctx.heal) {
          const value = src
            .slice(i + n)
            .replace(/\n/g, ' ')
            .trim();
          flush();
          if (value) out.push({ type: 'code', key: key(ctx, 'c'), value });
          i = src.length;
        } else {
          text += fence;
          i += n;
        }
        continue;
      }
      flush();
      let value = src.slice(i + n, close).replace(/\n/g, ' ');
      if (value.length > 2 && value.startsWith(' ') && value.endsWith(' '))
        value = value.slice(1, -1);
      out.push({ type: 'code', key: key(ctx, 'c'), value });
      i = close + n;
      continue;
    }

    if (ch === '<' && !ctx.inLink) {
      ANGLE_URL.lastIndex = i;
      const m = ANGLE_URL.exec(src);
      if (m) {
        pushLink(m[1], m[1]);
        i += m[0].length;
        continue;
      }
    }

    const allowHtml = ctx.opts.extensions?.includes('html') ?? false;
    if (ch === '<' && (allowHtml || ctx.opts.components?.length)) {
      const dropped = allowHtml ? droppedEnd(src, i) : undefined;
      if (dropped !== undefined) {
        i = dropped;
        continue;
      }
      const tag = allowHtml && readTag(src, i);
      if (tag) {
        i = html(tag, src, ctx, out, flush, pushLink);
        continue;
      }
      // `<su` at the end of a growing block may become `<sup>`, and `<Cha` a `<Chart>` of the
      // app's: show nothing until it does.
      if (ctx.heal && partialTag(src.slice(i), allowHtml, ctx.opts.components)) {
        i = src.length;
        continue;
      }
    }

    if (ch === 'h' && !ctx.inLink && (i === 0 || !/\w/.test(src[i - 1]))) {
      BARE_URL.lastIndex = i;
      const m = BARE_URL.exec(src);
      const url = m && trimUrl(m[0]);
      if (url && url.length > url.indexOf('://') + 3) {
        // At the end of a growing block the address may be cut short, so don't link it yet.
        if (ctx.heal && i + m![0].length === src.length) text += url;
        else pushLink(url, url);
        i += url.length;
        continue;
      }
    }

    // Image: ![alt](src "title" =WxH). A half-typed one shows nothing until its address is whole.
    if (ch === '!' && src[i + 1] === '[' && !ctx.inLink) {
      const labelEnd = findClose(src, i + 2, ']');
      const open = labelEnd !== -1 && src[labelEnd + 1] === '(';
      const hrefEnd = open ? findParenClose(src, labelEnd + 2) : -1;
      if (hrefEnd !== -1) {
        flush();
        const { href, ...rest } = destination(src.slice(labelEnd + 2, hrefEnd));
        out.push({
          type: 'image',
          key: key(ctx, 'img'),
          src: href,
          alt: src.slice(i + 2, labelEnd).replace(/[*_~`]/g, ''),
          ...rest,
        });
        i = hrefEnd + 1;
        continue;
      }
      const ref = labelEnd !== -1 && !open && reference(src, i + 2, labelEnd, ctx.opts.refs);
      if (ref) {
        flush();
        out.push({
          type: 'image',
          key: key(ctx, 'img'),
          src: ref.ref.href,
          alt: src.slice(i + 2, labelEnd).replace(/[*_~`]/g, ''),
          ...(ref.ref.title && { title: ref.ref.title }),
        });
        i = ref.end;
        continue;
      }
      if (ctx.heal && (labelEnd === -1 || open)) {
        i = src.length;
        continue;
      }
    }

    // Footnote reference: [^1]
    if (ch === '[' && src[i + 1] === '^') {
      const end = src.indexOf(']', i);
      const label = end === -1 ? '' : src.slice(i + 2, end);
      if (/^[^\s\]]+$/.test(label)) {
        flush();
        out.push({ type: 'footnoteRef', key: key(ctx, 'fn'), label });
        i = end + 1;
        continue;
      }
    }

    // Link: [label](href "title"), or a reference: [label][id], [label][], [label]
    if (ch === '[') {
      const labelEnd = ctx.inLink ? -1 : findClose(src, i + 1, ']');
      if (labelEnd !== -1 && src[labelEnd + 1] === '(') {
        const hrefEnd = findParenClose(src, labelEnd + 2);
        if (hrefEnd !== -1) {
          pushLink(destination(src.slice(labelEnd + 2, hrefEnd)).href, src.slice(i + 1, labelEnd));
          i = hrefEnd + 1;
          continue;
        }
      }
      const ref =
        labelEnd !== -1 &&
        src[labelEnd + 1] !== '(' &&
        reference(src, i + 1, labelEnd, ctx.opts.refs);
      if (ref) {
        pushLink(ref.ref.href, src.slice(i + 1, labelEnd));
        i = ref.end;
        continue;
      }
      if (ctx.heal && !ctx.inLink && !/\s/.test(src[i + 1] ?? ' ')) {
        // `[label](http`, `[label][id` or `[label` still typing: show the label, never a link to a
        // part address.
        const half =
          labelEnd === -1 ||
          src[labelEnd + 1] === '(' ||
          (src[labelEnd + 1] === '[' && findClose(src, labelEnd + 2, ']') === -1);
        if (half) {
          const end = labelEnd === -1 ? src.length : labelEnd;
          flush();
          out.push(
            ...walk(src.slice(i + 1, end), { ...ctx, prefix: `${ctx.prefix}:x${ctx.n++}`, n: 0 })
          );
          i = src.length;
          continue;
        }
      }
      text += ch;
      i += 1;
      continue;
    }

    const plugins = ctx.opts.plugins;
    if (plugins?.length && !ctx.inLink && (i === 0 || !/\w/.test(src[i - 1]))) {
      const hit = plugin(src, i, plugins);
      if (hit) {
        flush();
        const [value, ...groups] = hit.m;
        out.push({
          type: 'custom',
          key: key(ctx, 'p'),
          name: hit.p.name,
          value,
          groups: groups.map((g) => g ?? ''),
        });
        i += value.length;
        continue;
      }
    }

    // Longest delimiter first so `**` wins over `*`.
    let matched = false;
    for (const [d, type, ext] of DELIMS) {
      if (!src.startsWith(d, i)) continue;
      if (ext && !ctx.opts.extensions?.includes(ext)) continue;

      // snake_case stays intact.
      if (d[0] === '_' && i > 0 && /\w/.test(src[i - 1])) break;
      // An opener is followed by a non-space, so `2 * 3 * 4` is not emphasis.
      const after = src[i + d.length];
      if (after === undefined && ctx.heal && i > 0 && !/[\s*_~]/.test(src[i - 1])) {
        // A marker typed at the very end, as in `**bold*`, is the start of its closer.
        i += d.length;
        matched = true;
        break;
      }
      if (after === undefined || /\s/.test(after)) break;

      let close = findEmphasisClose(src, i + d.length, d);
      // Healing: the run is open, so it styles everything up to the end of the block. Not for a
      // lone `^` or `~`, which are too common in plain text (`2^n`, `~5 min`) to style on a guess.
      const open = close === -1 && ctx.heal && !(ext && d.length === 1);
      if (close === -1) {
        if (!open) break;
        close = src.length;
      }

      flush();
      const k = key(ctx, type[0]);
      const children = walk(src.slice(i + d.length, close), {
        ...ctx,
        prefix: k,
        n: 0,
        heal: open,
      });

      if (d === '***') {
        out.push({ type: 'strong', key: k, children: [{ type: 'em', key: `${k}:i`, children }] });
      } else {
        out.push({ type, key: k, children });
      }

      i = open ? close : close + d.length;
      matched = true;
      break;
    }
    if (matched) continue;

    text += ch;
    i += 1;
  }

  flush();
  return out;
}
