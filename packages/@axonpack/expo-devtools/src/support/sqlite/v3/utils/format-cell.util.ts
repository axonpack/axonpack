import type { JsonValue } from '../../../../core/utils/json-tree.util';
import { isTreeValue, parseStoredJson } from '../../../../core/utils/stored-json.util';

/**
 * A BLOB as a driver hands it back: expo-sqlite gives a Uint8Array, nitro-sqlite an ArrayBuffer.
 * Either would otherwise print every byte, or `[object ArrayBuffer]`.
 */
export function isBlob(value: unknown): value is ArrayBuffer | ArrayBufferView {
  return value instanceof ArrayBuffer || ArrayBuffer.isView(value);
}

/** How a BLOB reads anywhere the tab turns a value into text: its length, never its bytes. */
export function blobLabel(blob: ArrayBuffer | ArrayBufferView): string {
  return `<blob ${blob.byteLength} bytes>`;
}

/** How one SQLite value reads in a grid cell. `null` is told apart from the text `'NULL'` by the caller. */
export function formatCell(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (isBlob(value)) return blobLabel(value);
  return String(value);
}

/**
 * A cell's value as a tree to draw, or `null` when it is not a JSON object or array. Text that holds
 * JSON stored as a JSON string, as a key-value table often does, is unwrapped once more.
 */
export function cellJson(value: unknown): JsonValue[] | { [key: string]: JsonValue } | null {
  if (typeof value !== 'string') return null;
  let parsed = parseStoredJson(value);
  if (typeof parsed === 'string') parsed = parseStoredJson(parsed);
  return isTreeValue(parsed) ? parsed : null;
}
