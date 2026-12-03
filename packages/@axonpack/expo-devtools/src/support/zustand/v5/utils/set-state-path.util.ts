/** Reads `todos[2].done` into `['todos', '2', 'done']`, the way `formatStatePath` writes it. */
export function parseStatePath(text: string): string[] {
  return text.split(/[.[\]]+/).filter((key) => key.trim().length > 0);
}

/**
 * A copy of `state` with `value` at `path`. Only the objects along the path are copied, so every
 * other branch keeps its reference, and a missing step becomes an empty object.
 */
export function setAtPath(state: unknown, path: readonly string[], value: unknown): unknown {
  if (path.length === 0) return value;
  const [key, ...rest] = path;
  const container = typeof state === 'object' && state !== null ? state : {};
  const copy = (Array.isArray(container) ? [...container] : { ...container }) as Record<
    string,
    unknown
  >;
  copy[key] = setAtPath(copy[key], rest, value);
  return copy;
}

/** Reads the value typed into the set box. Returns nothing while the box is empty. */
export function parseTypedValue(text: string): { value?: unknown; error?: string; ok: boolean } {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { ok: false };
  try {
    return { value: JSON.parse(trimmed), ok: true };
  } catch {
    return { error: 'The value is not valid JSON.', ok: false };
  }
}
