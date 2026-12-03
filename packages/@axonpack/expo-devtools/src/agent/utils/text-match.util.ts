const REGEX = /^\/([\s\S]+)\/([a-z]*)$/;

export const isRegex = (pattern: string) => REGEX.test(pattern);

/**
 * Where a case-insensitive text, or a `/regex/flags`, first occurs: its index and length, or
 * undefined. `--grep` tests rows with it and `--context` cuts the text around the hit.
 */
export function textFinder(pattern: string): (text: string) => [number, number] | undefined {
  const regex = REGEX.exec(pattern);
  if (!regex) {
    const needle = pattern.toLowerCase();
    return (text) => {
      const at = text.toLowerCase().indexOf(needle);
      return at === -1 ? undefined : [at, needle.length];
    };
  }
  let compiled: RegExp;
  try {
    // `g` and `y` make a match resume from where it last stopped, which would skip rows.
    compiled = new RegExp(regex[1], regex[2].replace(/[gy]/g, ''));
  } catch (error) {
    throw new Error(`bad regex ${pattern}: ${(error as Error).message}`);
  }
  return (text) => {
    const hit = compiled.exec(text);
    return hit ? [hit.index, hit[0].length] : undefined;
  };
}

export function textTest(pattern: string): (text: string) => boolean {
  const find = textFinder(pattern);
  return (text) => find(text) !== undefined;
}

/**
 * The first value in a row that holds the text, as `<path>: ...<context>...`. Values only, not
 * keys: every row has a `status` key, so a key match would hit them all.
 */
export function findFirstMatch(
  value: unknown,
  find: (text: string) => [number, number] | undefined,
  context: number,
  path = ''
): string | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'object') {
    const text = String(value);
    const hit = find(text);
    if (!hit) return undefined;
    const from = Math.max(0, hit[0] - context);
    const to = Math.min(text.length, hit[0] + hit[1] + context);
    const before = from > 0 ? '...' : '';
    const after = to < text.length ? '...' : '';
    return `${path || 'value'}: ${before}${text.slice(from, to)}${after}`;
  }
  for (const [key, each] of Object.entries(value)) {
    const at = Array.isArray(value) ? `${path}[${key}]` : path ? `${path}.${key}` : key;
    const found = findFirstMatch(each, find, context, at);
    if (found !== undefined) return found;
  }
  return undefined;
}
