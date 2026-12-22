import type { BlockNode, ParseOptions } from '../types/markdown.type';
import { parse } from './parse-blocks.util';

const lineOf = (block: BlockNode) => Number(block.key.slice(1));

/**
 * The markdown a block was parsed from, such as for a "Copy as markdown" action. Pass the same
 * options the `Markdown` got. A block inside a list or quote gets the source up to the next
 * top-level block.
 */
export function blockSource(source: string, block: BlockNode, options?: ParseOptions): string {
  const start = lineOf(block);
  // The text is parsed again, which is fine for a tap but too slow to call on every render.
  const next = parse(source, options).blocks.find((b) => lineOf(b) > start);
  return source
    .split('\n')
    .slice(start, next ? lineOf(next) : undefined)
    .join('\n')
    .trim();
}
