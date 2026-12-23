import type { FileSystemEntry } from '../utils/file-entries.util';
import type { ExpoFileSystemLike, FileSystemRoot } from './read-file-system.service';

let deleteAllowed = false;

/** Set once at start from `fileSystem.allowDelete`. */
export function configureFileDelete(allowed: boolean) {
  deleteAllowed = allowed;
}

export function isFileDeleteAllowed(): boolean {
  return deleteAllowed;
}

/**
 * Deletes a file, or a folder and everything in it. Refused here rather than only in the button, so
 * no caller can delete what the app did not agree to. Ask the user first.
 */
export function deleteFileEntry(
  fs: ExpoFileSystemLike,
  root: FileSystemRoot,
  entry: FileSystemEntry
): { error?: string } {
  if (!deleteAllowed) return { error: 'Deleting is off. Set fileSystem.allowDelete to allow it.' };
  if (root.readOnly) return { error: `${root.label} is read-only.` };
  try {
    if (entry.isDirectory) new fs.Directory(entry.uri).delete();
    else new fs.File(entry.uri).delete();
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
