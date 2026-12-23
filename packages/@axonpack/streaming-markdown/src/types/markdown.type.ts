/*!
 * Adapted from react-native-streaming-markdown
 * Copyright (c) 2026 Syed Arbab Ali Shah
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 */

/**
 * The document model.
 *
 * Every node has a `key` taken from its position in the source, not from its index in a list.
 * While markdown streams in, node N keeps its key from one frame to the next, so React updates it
 * instead of remounting it.
 */

import type { ReactNode } from 'react';

/** A GitHub alert: `> [!NOTE]` and the other four. */
export type Callout = 'note' | 'tip' | 'important' | 'warning' | 'caution';

/** Styled runs: `**`, `*`, `~~`, and with their extension `++`, `==`, `||`, `^` and `~`. */
export type Span = 'strong' | 'em' | 'strike' | 'underline' | 'mark' | 'spoiler' | 'sup' | 'sub';

/** Syntax that is off unless asked for, because it reads differently in plain text. */
export type Extension =
  | 'underline'
  | 'highlight'
  | 'spoiler'
  | 'superscript'
  | 'subscript'
  | 'emoji'
  | 'typographer'
  | 'definitionList'
  | 'frontmatter'
  | 'html'
  | 'math';

/** Text matched by an `InlinePlugin`. */
export interface CustomNode {
  type: 'custom';
  key: string;
  /** The plugin's name. */
  name: string;
  /** The whole match, such as `@ada`. */
  value: string;
  /** The pattern's capture groups, such as `['ada']`. */
  groups: string[];
}

/**
 * Your own inline syntax, such as `@mentions` or `#tags`. `pattern` is tried where a word starts
 * (at the start of the text or after a character that isn't a letter, digit or `_`), never inside
 * code or a link. Without `render` the match shows as plain text.
 */
export interface InlinePlugin {
  name: string;
  pattern: RegExp;
  render?: (node: CustomNode) => ReactNode;
}

export type InlineNode =
  | { type: 'text'; key: string; value: string }
  | CustomNode
  | { type: Span; key: string; children: InlineNode[] }
  | { type: 'code'; key: string; value: string }
  /** TeX from `$x$`, `$$x$$` or `\(x\)`, with the `math` extension. */
  | { type: 'math'; key: string; value: string }
  | { type: 'link'; key: string; href: string; children: InlineNode[] }
  | { type: 'break'; key: string }
  /** A word that is still fading in, with `smooth`. Never made by `parse`. */
  | { type: 'fade'; key: string; value: string; color: string }
  | { type: 'footnoteRef'; key: string; label: string }
  | {
      type: 'image';
      key: string;
      /** As written. The renderer checks it against the URL rules before loading it. */
      src: string;
      alt: string;
      title?: string;
      width?: number;
      height?: number;
    };

export type BlockNode =
  | { type: 'paragraph'; key: string; children: InlineNode[] }
  | { type: 'heading'; key: string; level: 1 | 2 | 3 | 4 | 5 | 6; children: InlineNode[] }
  | { type: 'codeBlock'; key: string; lang?: string; value: string; open: boolean }
  | { type: 'list'; key: string; ordered: boolean; start: number; items: ListItem[] }
  | { type: 'blockquote'; key: string; children: BlockNode[]; callout?: Callout }
  | { type: 'rule'; key: string }
  /** TeX from a `$$` or `\[` block, with the `math` extension. `open` while its closer is to come. */
  | { type: 'mathBlock'; key: string; value: string; open: boolean }
  /** One of the app's own components, from a tag such as `<Chart data="1,2" />`. */
  | {
      type: 'component';
      key: string;
      name: string;
      /** As written, minus `on*`, `style` and `children`. */
      attrs: Record<string, string>;
      /** The markdown between the opening and closing tags. */
      children: BlockNode[];
    }
  /** `<details>` with its `<summary>`, with the `html` extension. `expanded` is the `open` attribute. */
  | {
      type: 'details';
      key: string;
      summary: InlineNode[];
      expanded: boolean;
      children: BlockNode[];
    }
  /** The YAML between `---` lines at the top, with the `frontmatter` extension. Never drawn. */
  | { type: 'frontmatter'; key: string; value: string; open: boolean }
  /** A term line followed by `: definition` lines, with the `definitionList` extension. */
  | { type: 'definitionList'; key: string; items: DefinitionItem[] }
  /** `[^label]: text`, rendered where it is written. */
  | { type: 'footnote'; key: string; label: string; children: BlockNode[] }
  | {
      type: 'table';
      key: string;
      /** One entry per column. */
      align: ('left' | 'center' | 'right' | undefined)[];
      head: InlineNode[][];
      rows: InlineNode[][][];
      /** Still streaming: the delimiter row or the last row may be unfinished. */
      open: boolean;
    };

export interface ListItem {
  key: string;
  children: BlockNode[];
  /** Set on a task item (`- [ ]` or `- [x]`). */
  checked?: boolean;
}

export interface DefinitionItem {
  key: string;
  term: InlineNode[];
  /** One entry per `: ` line, with its indented continuation lines. */
  definitions: InlineNode[][];
}

/** Link definitions (`[id]: url "title"`) by lower-cased label. */
export type LinkRefs = Record<string, { href: string; title?: string }>;

/** What the inline parser needs from the rest of the document. */
export interface InlineOptions {
  refs?: LinkRefs;
  extensions?: Extension[];
  plugins?: InlinePlugin[];
  components?: string[];
}

export interface ParseOptions {
  /** Syntax to turn on beyond CommonMark and GitHub's additions. */
  extensions?: Extension[];
  /** Your own inline syntax. See `InlinePlugin`. */
  plugins?: InlinePlugin[];
  /** Tag names of your own components, such as `Chart`, read when they open a line. */
  components?: string[];
  /**
   * The input may still be arriving. An unclosed inline delimiter stays literal text, and an
   * unclosed code fence becomes a code block. Default true.
   */
  streaming?: boolean;
}

export interface ParseResult {
  blocks: BlockNode[];
  /** `codeBlock` while the document ends inside a code fence that is not closed yet. */
  pending?: 'codeBlock';
}
