import type { InlineNode } from '../types/markdown.type';
import type { RenderEnv } from '../types/render-env.type';

const hasLink = (nodes: InlineNode[]): boolean =>
  nodes.some((n) => n.type === 'link' || ('children' in n && hasLink(n.children)));

/**
 * iOS starts a text selection on a long press anywhere in a selectable `Text`, nested links
 * included, and a nested `Text` can't opt out. So with `onLinkLongPress`, text holding a link isn't
 * selectable, or holding the link would open the Copy bubble as well.
 */
export const selectableWith = (nodes: InlineNode[], env: RenderEnv) =>
  env.selectable && !(env.onLinkLongPress && hasLink(nodes));
