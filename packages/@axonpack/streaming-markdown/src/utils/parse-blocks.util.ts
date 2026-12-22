/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

import type {
  BlockNode,
  Callout,
  DefinitionItem,
  InlineNode,
  InlineOptions,
  ListItem,
  ParseOptions,
  ParseResult,
} from '../types/markdown.type';
import { collectRefs, REF_DEF } from './parse-refs.util';
import { readComponentTag, tagBody } from './parse-html.util';
import { MATH_BLOCK, mathBlock } from './parse-math.util';
import { parseInline } from './parse-inline.util';
import { matchTable } from './parse-table.util';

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
const FOOTNOTE = /^ {0,3}\[\^([^\]\s]+)\]:\s?(.*)$/;
const CALLOUT = /^\[!(note|tip|important|warning|caution)\]\s*$/i;
const TASK = /^\[([ xX])\](?:\s+|$)/;
/** `: definition`. A lone `:` counts, so the list shows as soon as the colon arrives. */
const DEFINITION = /^ {0,3}:(?:\s+(.*))?$/;

const DETAILS = /^ {0,3}<details(\s[^>]*)?>/i;

const startsBlock = (line: string) =>
  HEADING.test(line) ||
  FENCE.test(line) ||
  RULE.test(line) ||
  QUOTE.test(line) ||
  FOOTNOTE.test(line);

export function parse(source: string, options: ParseOptions = {}): ParseResult {
  const text = source.replace(/\r\n?/g, '\n');
  return run(
    text,
    {
      streaming: options.streaming ?? true,
      inline: {
        refs: collectRefs(text),
        extensions: options.extensions,
        plugins: options.plugins,
        components: options.components,
      },
    },
    true,
    0,
    true
  );
}

/**
 * `tail` says this text ends where the whole document ends. Only then can its last run still be
 * growing, so only then is an unclosed inline marker healed. `offset` is the source line this text
 * starts on, so every key, nested ones too, names its own line in the whole document.
 */
interface RunOptions {
  streaming: boolean;
  inline: InlineOptions;
}

/** `top` is the document's own first line, where frontmatter may start. */
function run(
  source: string,
  o: RunOptions,
  tail: boolean,
  offset: number,
  top = false
): ParseResult {
  const { streaming } = o;
  const inline = (text: string, key: string, heal = false) =>
    parseInline(text, key, heal, o.inline);
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const atEnd = (from: number) => {
    for (let j = from; j < lines.length; j += 1) if (lines[j].trim() !== '') return false;
    return true;
  };
  const heal = (from: number) => streaming && tail && atEnd(from);
  const k = (line: number) => `b${offset + line}`;
  const blocks: BlockNode[] = [];
  let pending: ParseResult['pending'];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // Frontmatter: `---` on the first line, up to the next `---` or `...`. Kept, never drawn. While
    // streaming, an unclosed one hides what follows; once the text is done, it is a rule after all.
    if (top && i === 0 && /^---\s*$/.test(line) && o.inline.extensions?.includes('frontmatter')) {
      let end = 1;
      while (end < lines.length && !/^(?:---|\.\.\.)\s*$/.test(lines[end])) end += 1;
      const open = end === lines.length;
      if (!open || streaming) {
        blocks.push({
          type: 'frontmatter',
          key: k(0),
          value: lines.slice(1, end).join('\n'),
          open,
        });
        i = end + 1;
        continue;
      }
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
        key: k(start),
        lang: fence[2],
        value: body.join('\n'),
        open: !closed,
      });
      if (!closed && streaming) pending = 'codeBlock';
      continue;
    }

    // `<details>` up to its matching `</details>` (or the end), with the summary pulled out and
    // the rest parsed as markdown.
    // An app's own component, self-closing or wrapping markdown. Checked before `<details>`, so an
    // app may take that name too.
    const tag = o.inline.components?.length && readComponentTag(line, o.inline.components);
    if (tag) {
      const start = i;
      const { body, next } = tag.selfClosing
        ? { body: '', next: i + 1 }
        : tagBody(lines, i, tag.name, tag.length);
      i = next;
      const sub = run(body, o, tail && atEnd(i), offset + start);
      if (sub.pending) pending = sub.pending;
      blocks.push({
        type: 'component',
        key: k(start),
        name: tag.name,
        attrs: tag.attrs,
        children: sub.blocks,
      });
      continue;
    }

    const details = o.inline.extensions?.includes('html') && line.match(DETAILS);
    if (details) {
      const start = i;
      const { body, next } = tagBody(lines, i, 'details', details[0].length, 'i');
      i = next;
      const summary = body.match(/<summary[^>]*>([^\n]*?)(?:<\/summary\s*>|$)/im);
      const sub = run(
        summary ? body.replace(summary[0], '') : body,
        o,
        tail && atEnd(i),
        offset + start
      );
      if (sub.pending) pending = sub.pending;
      blocks.push({
        type: 'details',
        key: k(start),
        summary: summary ? inline(summary[1], `${k(start)}:s`) : [],
        expanded: /\bopen\b/i.test(details[1] ?? ''),
        children: sub.blocks,
      });
      continue;
    }

    const math = o.inline.extensions?.includes('math') && mathBlock(lines, i);
    if (math) {
      blocks.push({ type: 'mathBlock', key: k(i), value: math.value, open: math.open });
      i = math.next;
      continue;
    }

    // A footnote: its first line, then lines indented under it (blank lines between them too).
    const note = line.match(FOOTNOTE);
    if (note) {
      const start = i;
      const content = [note[2]];
      i += 1;
      while (i < lines.length) {
        let next = i;
        while (next < lines.length && lines[next].trim() === '') next += 1;
        if (next >= lines.length || !/^\s{2,}\S/.test(lines[next])) break;
        while (i <= next) content.push(lines[i++].replace(/^\s{1,4}/, ''));
      }
      const sub = run(content.join('\n'), o, tail && atEnd(i), offset + start);
      if (sub.pending) pending = sub.pending;
      blocks.push({ type: 'footnote', key: k(start), label: note[1], children: sub.blocks });
      continue;
    }

    // A link definition renders nothing; collectRefs has already read it.
    if (REF_DEF.test(line)) {
      i += 1;
      continue;
    }

    // Before lists, so `---` is not a bullet.
    if (RULE.test(line)) {
      blocks.push({ type: 'rule', key: k(i) });
      i += 1;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      const level = heading[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      blocks.push({
        type: 'heading',
        key: k(i),
        level,
        children: inline(heading[2].replace(/\s+#+\s*$/, ''), k(i), heal(i + 1)),
      });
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
      // `> [!NOTE]` makes a callout. While `[!NO` is still arriving it shows as an empty quote.
      const alert = inner[0].match(CALLOUT);
      const partial = !alert && /^\[!\w*\]?\s*$/.test(inner[0]) && heal(i);
      if (alert || partial) inner[0] = '';
      const sub = run(inner.join('\n'), o, tail && atEnd(i), offset + start);
      if (sub.pending) pending = sub.pending;
      blocks.push({
        type: 'blockquote',
        key: k(start),
        children: sub.blocks,
        ...(alert && { callout: alert[1].toLowerCase() as Callout }),
      });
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

        const task = content[0].match(TASK);
        if (task) content[0] = content[0].slice(task[0].length);
        const sub = run(content.join('\n'), o, tail && atEnd(i), offset + itemStart);
        if (sub.pending) pending = sub.pending;
        items.push({
          key: k(itemStart),
          children: sub.blocks,
          ...(task && { checked: task[1] !== ' ' }),
        });
      }

      blocks.push({
        type: 'list',
        key: k(start),
        ordered: isOrdered,
        start: isOrdered ? Number(ordered![2]) : 1,
        items,
      });
      continue;
    }

    const table = matchTable(lines, i, heal, startsBlock);
    if (table) {
      const key = k(i);
      const last = table.rows.length;
      const cells = (row: string[], r: number) =>
        row.map((cell, c) =>
          inline(cell, `${key}:${r}.${c}`, table.open && r === last && c === row.length - 1)
        );
      blocks.push({
        type: 'table',
        key,
        align: table.align,
        head: cells(table.head, 0),
        rows: table.rows.map((row, r) => cells(row, r + 1)),
        open: table.open,
      });
      i = table.end;
      continue;
    }

    // Definition list: a term line, then one or more `: ` lines. A blank line ends the list, so a
    // finished list never changes when the next one arrives.
    const defs = o.inline.extensions?.includes('definitionList');
    if (defs && DEFINITION.test(lines[i + 1] ?? '') && !DEFINITION.test(line)) {
      const start = i;
      const items: DefinitionItem[] = [];
      while (i < lines.length && DEFINITION.test(lines[i + 1] ?? '')) {
        const termLine = i;
        const term = inline(lines[i].trim(), k(i));
        const definitions: InlineNode[][] = [];
        i += 1;
        while (i < lines.length && DEFINITION.test(lines[i])) {
          const at = i;
          const text = [lines[i].match(DEFINITION)![1] ?? ''];
          i += 1;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i])) text.push(lines[i++].trim());
          definitions.push(inline(text.join('\n'), k(at), heal(i)));
        }
        items.push({ key: k(termLine), term, definitions });
      }
      blocks.push({ type: 'definitionList', key: k(start), items });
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
      blocks.push({ type: 'codeBlock', key: k(start), value: body.join('\n'), open: false });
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
      // The line before a `: ` line is a term, not part of this paragraph.
      if (para.length && defs && DEFINITION.test(lines[i + 1] ?? '')) break;
      if (para.length && o.inline.extensions?.includes('html') && DETAILS.test(raw)) break;
      if (para.length && o.inline.extensions?.includes('math') && MATH_BLOCK.test(raw)) break;
      if (para.length && o.inline.components?.length && readComponentTag(raw, o.inline.components))
        break;
      para.push(raw);
      i += 1;
    }
    const text = para.join('\n');
    if (setext) {
      blocks.push({
        type: 'heading',
        key: k(start),
        level: setext,
        children: inline(text, k(start)),
      });
      continue;
    }
    blocks.push({
      type: 'paragraph',
      key: k(start),
      children: inline(text, k(start), heal(i)),
    });
  }

  return { blocks, pending };
}

/**
 * Streaming parser with a memory. When the new source only adds text to the old one, blocks before
 * the last one can't change, so they are kept as the same objects (React.memo skips them) and
 * only the text from the last block's first line is parsed again.
 */
export function createParser(options: ParseOptions = {}): (source: string) => ParseResult {
  const streaming = options.streaming ?? true;
  let prev = '';
  let prevRefs = '';
  let prevBlocks: BlockNode[] = [];
  // Where the last block's line starts, so finding it again doesn't count lines from the top.
  let mark = { line: 0, at: 0 };

  return (raw) => {
    const source = raw.replace(/\r\n?/g, '\n');
    const refs = collectRefs(source);
    const o = {
      streaming,
      inline: {
        refs,
        extensions: options.extensions,
        plugins: options.plugins,
        components: options.components,
      },
    };
    // A new or changed link definition can turn text anywhere above it into a link.
    const sameRefs = JSON.stringify(refs) === prevRefs;
    prevRefs = JSON.stringify(refs);
    const last = prevBlocks[prevBlocks.length - 1];
    if (!last || !sameRefs || !source.startsWith(prev)) {
      const result = run(source, o, true, 0, true);
      mark = { line: 0, at: 0 };
      prev = source;
      prevBlocks = result.blocks;
      return result;
    }
    const line = Number(last.key.slice(1));
    if (line < mark.line) mark = { line: 0, at: 0 };
    let from = mark.at;
    for (let n = mark.line; n < line; n += 1) from = source.indexOf('\n', from) + 1;
    mark = { line, at: from };
    const result = run(source.slice(from), o, true, line, line === 0);
    const blocks = [...prevBlocks.slice(0, -1), ...result.blocks];
    prev = source;
    prevBlocks = blocks;
    return { blocks, pending: result.pending };
  };
}
