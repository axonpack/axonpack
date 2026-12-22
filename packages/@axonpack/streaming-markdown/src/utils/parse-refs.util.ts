import type { LinkRefs } from '../types/markdown.type';

/** `[id]: https://x.io "title"`. A `[^id]:` line is a footnote, not a link. */
export const REF_DEF =
  /^ {0,3}\[([^\]^][^\]]*)\]:\s*(<[^>]*>|\S+)(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?\s*$/;

/** Labels match without case and with runs of space folded, as CommonMark has it. */
export const refLabel = (label: string) => label.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Every link definition in the document. A definition can come after the links that use it, so
 * this reads the whole text, not just the block being parsed. The first definition of a label wins.
 */
export function collectRefs(source: string): LinkRefs {
  const refs: LinkRefs = {};
  // Runs on every streamed update over the whole text, so skip the line split when there is
  // nothing to find.
  if (!source.includes(']:')) return refs;
  let fence = false;
  for (const line of source.split('\n')) {
    if (/^ {0,3}(`{3,}|~{3,})/.test(line)) fence = !fence;
    const m = !fence && line.match(REF_DEF);
    if (!m) continue;
    const label = refLabel(m[1]);
    if (label in refs) continue;
    refs[label] = {
      href: m[2].replace(/^<(.*)>$/, '$1'),
      ...(m[3] && { title: m[3].slice(1, -1) }),
    };
  }
  return refs;
}
