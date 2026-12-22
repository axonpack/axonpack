/** How a BLOB reads anywhere the tab turns a value into text: its length, never its bytes. */
export function blobLabel(blob: Uint8Array): string {
  return `<blob ${blob.byteLength} bytes>`;
}

/** How one SQLite value reads in a grid cell. `null` is told apart from the text `'NULL'` by the caller. */
export function formatCell(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  // BLOB columns come back as a Uint8Array, which would otherwise print every byte.
  if (value instanceof Uint8Array) return blobLabel(value);
  return String(value);
}
