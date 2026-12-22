import { isExpandable, type JsonValue } from './json-tree.util';

/** `null` for anything that isn't parseable JSON — including the literal text `null`. */
export function parseStoredJson(text: string): JsonValue | null {
  try {
    return JSON.parse(text) as JsonValue;
  } catch {
    return null;
  }
}

/** Whether the parsed value is worth rendering as a tree rather than as text. */
export function isTreeValue(
  value: JsonValue | null
): value is JsonValue[] | { [key: string]: JsonValue } {
  return value !== null && isExpandable(value);
}
