import { formatSize } from '../../../core/utils/format-bytes.util';

export type FileSystemEntry = { name: string; uri: string; isDirectory: boolean };

export type FilePreviewKind = 'text' | 'image' | 'binary';

/** Enough bytes to tell text from binary, and exactly what the hex view shows at most. */
export const HEAD_BYTES = 8192;

/** Past this a text file is shown as hex instead: one `Text` holding megabytes stalls the panel. */
export const MAX_TEXT_PREVIEW_BYTES = 256 * 1024;

export function nameFromUri(uri: string): string {
  return decodeUriSafe(uri.replace(/\/+$/, '').split('/').pop() ?? uri);
}

/** The folder above `uri`, or `null` once `uri` is the root itself: the tab never leaves its root. */
export function parentUri(uri: string, rootUri: string): string | null {
  const trimmed = uri.replace(/\/+$/, '');
  if (trimmed.length <= rootUri.replace(/\/+$/, '').length) return null;
  return trimmed.slice(0, trimmed.lastIndexOf('/') + 1);
}

/**
 * Folders first, then by name. Lowercased once per entry rather than per comparison, and compared
 * with `<` rather than `localeCompare`, which is slow enough on Hermes to matter at ten thousand
 * entries.
 */
export function sortFileEntries(entries: FileSystemEntry[]): FileSystemEntry[] {
  return entries
    .map((entry) => ({ entry, key: entry.name.toLowerCase() }))
    .sort((a, b) => {
      if (a.entry.isDirectory !== b.entry.isDirectory) return a.entry.isDirectory ? -1 : 1;
      return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    })
    .map(({ entry }) => entry);
}

/**
 * How to show a file. The type comes from the platform, which goes by the extension; SVG is text
 * because `Image` cannot draw it. Anything else counts as text unless its first bytes hold a NUL,
 * which no text encoding a mobile app writes would produce.
 */
export function previewKind(mimeType: string | null, head: Uint8Array): FilePreviewKind {
  if (mimeType?.startsWith('image/') && !mimeType.includes('svg')) return 'image';
  return head.includes(0) ? 'binary' : 'text';
}

/** Size, type and last change on one line, leaving out what the platform didn't give. */
export function fileStatLabel(stat: {
  size: number | null;
  mimeType: string | null;
  modified: number | null;
}): string {
  return [
    formatSize(stat.size ?? undefined),
    stat.mimeType,
    stat.modified !== null && new Date(stat.modified).toLocaleString(),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Where a folder is, under its root's label: `Documents/notes/2024`. */
export function folderPathLabel(folderUri: string, root: { label: string; uri: string }): string {
  const below = folderUri.slice(root.uri.length).replace(/\/+$/, '');
  return below ? `${root.label}/${decodeUriSafe(below)}` : root.label;
}

/** A name that isn't valid percent-encoding, such as `100%.txt`, is shown as it is. */
function decodeUriSafe(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
