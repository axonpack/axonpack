import type { InlineNode } from '../types/markdown.type';

/** The words of inline nodes without their markup, for a label a screen reader reads. */
export const inlineText = (nodes: InlineNode[]): string =>
  nodes
    .map((n) =>
      'children' in n
        ? inlineText(n.children)
        : n.type === 'image'
          ? n.alt
          : 'value' in n
            ? String(n.value)
            : ''
    )
    .join('');
