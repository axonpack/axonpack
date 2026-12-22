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
