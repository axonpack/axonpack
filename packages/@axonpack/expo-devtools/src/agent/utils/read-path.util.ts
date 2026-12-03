/** What `readPath` answers for a path that isn't there, so a stored `undefined` still counts. */
export const MISSING = Symbol('missing');

/** `response.body.items[0].id` as `['response', 'body', 'items', '0', 'id']`. */
export function splitPath(path: string): string[] {
  return path
    .replace(/\[(\w+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);
}

export function readPath(value: unknown, parts: readonly string[]): unknown {
  let at = value;
  for (const part of parts) {
    // Own keys only, so `constructor` or `toString` never read through to the prototype.
    if (at == null || typeof at !== 'object' || !Object.prototype.hasOwnProperty.call(at, part)) {
      return MISSING;
    }
    at = (at as Record<string, unknown>)[part];
  }
  return at;
}

/** Every path in a value, objects first then their keys, for an error on a path that isn't there. */
export function listPaths(value: unknown, depth = 3, path = ''): string[] {
  if (value == null || typeof value !== 'object' || depth === 0) return [];
  // One item stands for an array, or a list of 500 would print 500 paths.
  const entries = Array.isArray(value)
    ? value.slice(0, 1).map((each) => ['0', each] as const)
    : Object.entries(value);
  return entries.flatMap(([key, each]) => {
    const at = Array.isArray(value) ? `${path}[${key}]` : path ? `${path}.${key}` : key;
    return [at, ...listPaths(each, depth - 1, at)];
  });
}

/** Bytes of a value as JSON, UTF-8, which is what the CLI hands an agent. */
export function countBytes(value: unknown): number {
  const text = typeof value === 'string' ? value : (JSON.stringify(value) ?? '');
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    // A surrogate pair is one 4-byte character, counted 2 per half.
    else if (code >= 0xd800 && code <= 0xdfff) bytes += 2;
    else bytes += 3;
  }
  return bytes;
}
