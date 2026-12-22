/**
 * Math, with the `math` extension: `$x$`, `$$x$$` and `\(x\)` inline, and `$$` or `\[` blocks.
 *
 * Prices stay text: an opening `$` needs a non-space after it (unless the content is clearly TeX,
 * as in `$ x^2 $`), and the first `$` after it closes
 * only with a non-space before it and no digit after it, so `$5 and $10` is not math. While streaming, an open run is math
 * to the end of the block, except when it starts with a digit (`I paid $5`).
 */
export function inlineMath(src: string, i: number, heal: boolean) {
  if (src.startsWith('\\(', i)) {
    const close = src.indexOf('\\)', i + 2);
    if (close !== -1) return { value: src.slice(i + 2, close), end: close + 2 };
    return heal ? { value: src.slice(i + 2), end: src.length } : undefined;
  }
  const d = src[i + 1] === '$' ? '$$' : '$';
  const from = i + d.length;
  const first = src[from];
  if (first === undefined) return undefined;
  for (let j = from + 1; j < src.length; j += 1) {
    if (src[j] === '\\') j += 1;
    else if (src.startsWith(d, j)) return closeAt(src, from, j, d);
  }
  if (!heal || /[\s\d]/.test(first)) return undefined;
  // Half of a closing `$$` is held back, so it never shows inside the math for one chunk.
  const end = d === '$$' && src.endsWith('$') && !src.endsWith('\\$') ? src.length - 1 : src.length;
  return { value: src.slice(from, end), end: src.length };
}

// Only the first `$` after the opener may close it, as in pandoc: when it can't (`$5, get $x$`),
// the opener is plain text and the scan tries the next `$`.
function closeAt(src: string, from: number, j: number, d: string) {
  const value = src.slice(from, j);
  const end = j + d.length;
  if (/\d/.test(src[end] ?? '')) return undefined;
  if (!/\s/.test(value[0]) && !/\s/.test(value[value.length - 1])) return { value, end };
  // Models often write `$ b^2 - 4ac $`. Spaces inside are allowed only for content that is clearly
  // TeX, so `$ 5 and $ 10` stays text.
  return /[\^_]|\\[a-zA-Z]/.test(value) && value.trim() ? { value: value.trim(), end } : undefined;
}

/** A line that opens a math block: `$$` or `\[` alone, or a whole `$$ x $$` on one line. */
export const MATH_BLOCK = /^ {0,3}(?:(\$\$|\\\[)\s*$|\$\$(.+)\$\$\s*$|\\\[(.+)\\\]\s*$)/;

/** The math block opened on `lines[i]`, up to its closing line, or to the end while open. */
export function mathBlock(lines: string[], i: number) {
  const m = lines[i].match(MATH_BLOCK);
  if (!m) return undefined;
  const one = m[2] ?? m[3];
  if (one !== undefined) return { value: one.trim(), next: i + 1, open: false };
  const close = m[1] === '$$' ? '$$' : '\\]';
  const body: string[] = [];
  for (let j = i + 1; j < lines.length; j += 1) {
    const line = lines[j].trimEnd();
    if (line.endsWith(close)) {
      body.push(line.slice(0, -close.length));
      return { value: body.join('\n').trim(), next: j + 1, open: false };
    }
    body.push(lines[j]);
  }
  return { value: body.join('\n').trim(), next: lines.length, open: true };
}
