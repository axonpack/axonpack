import { useEffect, useState } from 'react';

import { encodeBytesToBase64 } from '../../../core/utils/base64.util';
import { isRedactedStorageKey } from '../../storage/services/redact-storage.service';
import {
  HEAD_BYTES,
  MAX_TEXT_PREVIEW_BYTES,
  previewKind,
  type FilePreviewKind,
  type FileSystemEntry,
} from '../utils/file-entries.util';
import {
  readBytes,
  readText,
  statFile,
  type ExpoFileSystemLike,
  type FileStat,
} from './read-file-system.service';

/** Past this the React Native DevTools tab names an image instead of drawing it. */
const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024;

export type FilePreview =
  | { state: 'loading' }
  | { state: 'redacted'; stat: FileStat | null }
  | { state: 'error'; error: string }
  | {
      state: 'ready';
      stat: FileStat;
      kind: FilePreviewKind;
      /** Set for text up to `MAX_TEXT_PREVIEW_BYTES`. */
      text?: string;
      /** The first `HEAD_BYTES`, for the hex view of anything not shown as text or an image. */
      headBase64: string;
      /** Only when asked for: a page in Chrome can't load the app's `file://` URLs. */
      imageDataUrl?: string;
    };

async function readPreview(
  fs: ExpoFileSystemLike,
  entry: FileSystemEntry,
  inlineImage: boolean
): Promise<FilePreview> {
  const stat = statFile(fs, entry.uri);
  // The name is all that decides it, so nothing of the file is read.
  if (isRedactedStorageKey(entry.name)) return { state: 'redacted', stat };
  if (!stat) return { state: 'error', error: 'This file can no longer be read.' };
  const head = await readBytes(fs, entry.uri, HEAD_BYTES);
  const kind = previewKind(stat.mimeType, head);
  const size = stat.size ?? 0;
  return {
    state: 'ready',
    stat,
    kind,
    headBase64: encodeBytesToBase64(head),
    text:
      kind === 'text' && size <= MAX_TEXT_PREVIEW_BYTES ? await readText(fs, entry.uri) : undefined,
    imageDataUrl:
      inlineImage && kind === 'image' && size <= MAX_INLINE_IMAGE_BYTES
        ? `data:${stat.mimeType};base64,${encodeBytesToBase64(await readBytes(fs, entry.uri, size))}`
        : undefined,
  };
}

/** Reads a file for the sheet or the pane. A preview that lands after another file opened is dropped. */
export function useFilePreview(
  fs: ExpoFileSystemLike | null,
  entry: FileSystemEntry | null,
  { inlineImage = false } = {}
): FilePreview | null {
  const [preview, setPreview] = useState<{ uri: string; value: FilePreview } | null>(null);

  useEffect(() => {
    if (!fs || !entry || entry.isDirectory) return;
    let current = true;
    readPreview(fs, entry, inlineImage)
      .catch((error): FilePreview => ({ state: 'error', error: String(error) }))
      .then((value) => current && setPreview({ uri: entry.uri, value }));
    return () => {
      current = false;
    };
  }, [fs, entry, inlineImage]);

  if (!entry || entry.isDirectory) return null;
  return preview?.uri === entry.uri ? preview.value : { state: 'loading' };
}
