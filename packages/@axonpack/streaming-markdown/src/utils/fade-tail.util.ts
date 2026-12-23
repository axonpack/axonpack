import type { BlockNode, InlineNode } from '../types/markdown.type';

/** `#RRGGBB` or `#RGB` as `rgba(...)` at `alpha`. Anything else is returned unchanged. */
export function withAlpha(color: string, alpha: number): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
}

/**
 * Walks the inline nodes from the end and swaps the last words for `fade` nodes, one per word, with
 * `alphas[0]` for the last word. Stops at the first node that isn't text or a styled run (a link, code),
 * which keeps its own colour.
 */
function fadeNodes(
  nodes: InlineNode[],
  alphas: number[],
  color: string,
  used: { n: number }
): InlineNode[] {
  const out: InlineNode[] = [];
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (used.n >= alphas.length) {
      out.push(...nodes.slice(0, i + 1).reverse());
      break;
    }
    if ('children' in n && n.type !== 'link') {
      out.push({ ...n, children: fadeNodes(n.children, alphas, color, used) } as InlineNode);
    } else if (n.type === 'text') {
      const parts = n.value.split(/(\s+)/);
      const tail: InlineNode[] = [];
      let space = '';
      let k = parts.length - 1;
      for (; k >= 0 && used.n < alphas.length; k--) {
        if (!parts[k]) continue;
        if (/^\s+$/.test(parts[k])) space = parts[k];
        else {
          tail.push({
            type: 'fade',
            key: `${n.key}f${k}`,
            value: parts[k] + space,
            color: withAlpha(color, alphas[used.n++]),
          });
          space = '';
        }
      }
      const rest = parts.slice(0, k + 1).join('') + space;
      if (rest) tail.push({ ...n, value: rest });
      out.push(...tail);
    } else {
      out.push(...nodes.slice(0, i + 1).reverse());
      break;
    }
  }
  return out.reverse();
}

/**
 * The last block with its last words faded: `alphas` is the opacity of each word from the end. Only
 * the last text in a paragraph, heading, list or quote is touched; other blocks come back as they are.
 */
export function fadeLast(
  block: BlockNode,
  alphas: number[],
  colors: { text: string; heading: string }
): BlockNode {
  if (!alphas.length) return block;
  switch (block.type) {
    case 'paragraph':
      return {
        ...block,
        children: fadeNodes(block.children, alphas, colors.text, { n: 0 }),
      };
    case 'heading':
      return {
        ...block,
        children: fadeNodes(block.children, alphas, colors.heading, { n: 0 }),
      };
    case 'blockquote': {
      const last = block.children.length - 1;
      if (last < 0) return block;
      const children = block.children.slice();
      children[last] = fadeLast(children[last], alphas, colors);
      return { ...block, children };
    }
    case 'list': {
      const items = block.items.slice();
      const item = items[items.length - 1];
      if (!item?.children.length) return block;
      const children = item.children.slice();
      children[children.length - 1] = fadeLast(children[children.length - 1], alphas, colors);
      items[items.length - 1] = { ...item, children };
      return { ...block, items };
    }
    default:
      return block;
  }
}
