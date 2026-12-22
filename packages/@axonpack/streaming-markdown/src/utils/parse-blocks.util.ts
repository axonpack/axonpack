/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import type { BlockNode, ListItem, ParseOptions, ParseResult } from '../types/markdown.type';
import { parseInline, pendingInline } from './parse-inline.util';

/**
 * Block parser.
 *
 * Keys come from the source line a block starts on, so a block keeps its identity as more text
 * arrives below it. Keying by array index would shift every key when a block is inserted.
 */

const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*)$/;
const SETEXT = /^ {0,3}(=+|-+)\s*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]+)?[^`]*$/;
const BULLET = /^(\s*)([-*+])\s+(.*)$/;
const ORDERED = /^(\s*)(\d{1,9})[.)]\s+(.*)$/;
const QUOTE = /^ {0,3}>\s?(.*)$/;
const INDENTED = /^(?: {4}|\t)/;

const startsBlock = (line: string) =>
  HEADING.test(line) || FENCE.test(line) || RULE.test(line) || QUOTE.test(line);

export function parse(source: string, options: ParseOptions = {}): ParseResult {
  const streaming = options.streaming ?? true;
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: BlockNode[] = [];
  let pending: ParseResult['pending'];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i += 1;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      const marker = fence[1][0];
      const closer = new RegExp(`^ {0,3}${marker}{${fence[1].length},}\\s*$`);
      const start = i;
      const body: string[] = [];
      i += 1;
      let closed = false;
      while (i < lines.length) {
        if (closer.test(lines[i])) {
          closed = true;
          i += 1;
          break;
        }
        body.push(lines[i]);
        i += 1;
      }
      // An unclosed fence still renders as code. Holding it back as text would restyle the whole
      // snippet when the closing fence lands.
      blocks.push({
        type: 'codeBlock',
        key: `b${start}`,
        lang: fence[2],
        value: body.join('\n'),
        open: !closed,
      });
      if (!closed && streaming) pending = 'codeBlock';
      continue;
    }

    // Before lists, so `---` is not a bullet.
    if (RULE.test(line)) {
      blocks.push({ type: 'rule', key: `b${i}` });
      i += 1;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      const level = heading[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      blocks.push({
        type: 'heading',
        key: `b${i}`,
        level,
        children: parseInline(heading[2].replace(/\s+#+\s*$/, ''), `b${i}`),
      });
      // A heading on the last line may still be growing.
      if (streaming && i === lines.length - 1) pending = 'heading';
      i += 1;
      continue;
    }

    if (QUOTE.test(line)) {
      const start = i;
      const inner: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        inner.push(lines[i].match(QUOTE)![1]);
        i += 1;
      }
      const sub = parse(inner.join('\n'), { streaming });
      if (sub.pending) pending = sub.pending;
      blocks.push({ type: 'blockquote', key: `b${start}`, children: sub.blocks });
      continue;
    }

    const bullet = line.match(BULLET);
    const ordered = line.match(ORDERED);
    if (bullet || ordered) {
      const start = i;
      const isOrdered = Boolean(ordered);
      const marker = isOrdered ? ORDERED : BULLET;
      const baseIndent = (bullet ?? ordered)![1].length;
      const items: ListItem[] = [];

      while (i < lines.length) {
        const m = lines[i].match(marker);
        if (!m || m[1].length !== baseIndent) {
          // A blank line inside a list is allowed if a matching item follows.
          if (lines[i].trim() === '' && i + 1 < lines.length) {
            const next = lines[i + 1].match(marker);
            if (next && next[1].length === baseIndent) {
              i += 1;
              continue;
            }
          }
          break;
        }

        const itemStart = i;
        const content: string[] = [m[3]];
        // Where the item's text starts, so `1. ` strips three columns and `- ` two.
        const contentIndent = m[0].length - m[3].length;
        i += 1;

        // Continuation lines and nested lists belong to this item.
        while (i < lines.length) {
          const raw = lines[i];
          if (raw.trim() === '') {
            // A blank line stays in the item when the next text is indented under it, like a
            // code block or a second paragraph inside a numbered step.
            let next = i + 1;
            while (next < lines.length && lines[next].trim() === '') next += 1;
            if (
              next < lines.length &&
              lines[next].length - lines[next].trimStart().length > baseIndent
            ) {
              content.push('');
              i += 1;
              continue;
            }
            break;
          }
          const indent = raw.length - raw.trimStart().length;
          if (indent > baseIndent) {
            content.push(raw.slice(Math.min(indent, contentIndent)));
            i += 1;
            continue;
          }
          if (raw.match(marker) || startsBlock(raw)) break;
          // Lazy continuation of the item's paragraph.
          content.push(raw.trim());
          i += 1;
        }

        const sub = parse(content.join('\n'), { streaming });
        if (sub.pending) pending = sub.pending;
        items.push({ key: `b${itemStart}`, children: sub.blocks });
      }

      blocks.push({
        type: 'list',
        key: `b${start}`,
        ordered: isOrdered,
        start: isOrdered ? Number(ordered![2]) : 1,
        items,
      });
      if (streaming && i >= lines.length && lines[lines.length - 1].trim() !== '') {
        pending = pending ?? 'listItem';
      }
      continue;
    }

    if (INDENTED.test(line)) {
      const start = i;
      const body: string[] = [];
      while (i < lines.length && (lines[i].trim() === '' || INDENTED.test(lines[i]))) {
        body.push(lines[i].replace(INDENTED, ''));
        i += 1;
      }
      while (body.length && body[body.length - 1].trim() === '') body.pop();
      blocks.push({ type: 'codeBlock', key: `b${start}`, value: body.join('\n'), open: false });
      continue;
    }

    const start = i;
    const para: string[] = [];
    let setext: 1 | 2 | undefined;
    while (i < lines.length) {
      const raw = lines[i];
      if (raw.trim() === '') break;
      const underline = raw.match(SETEXT);
      if (para.length && underline) {
        setext = underline[1][0] === '=' ? 1 : 2;
        i += 1;
        break;
      }
      if (startsBlock(raw) || BULLET.test(raw) || ORDERED.test(raw)) break;
      para.push(raw);
      i += 1;
    }
    const text = para.join('\n');
    if (setext) {
      blocks.push({
        type: 'heading',
        key: `b${start}`,
        level: setext,
        children: parseInline(text, `b${start}`),
      });
      continue;
    }
    blocks.push({ type: 'paragraph', key: `b${start}`, children: parseInline(text, `b${start}`) });
    if (streaming && i >= lines.length) {
      pending = pending ?? pendingInline(text);
    }
  }

  return { blocks, pending };
}
