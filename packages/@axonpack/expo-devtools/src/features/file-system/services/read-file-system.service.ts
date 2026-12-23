import { nameFromUri, sortFileEntries, type FileSystemEntry } from '../utils/file-entries.util';

/**
 * The least of `expo-file-system`'s `File` / `Directory` / `Paths` API the tab needs, so this package
 * does not depend on it. Pass the module itself: `import * as FileSystem from 'expo-file-system'`.
 * The example app's typecheck against the real module keeps this honest.
 */
export type ExpoFileSystemLike = {
  Paths: {
    document: { uri: string };
    cache: { uri: string };
    bundle?: { uri: string };
  };
  Directory: new (uri: string) => {
    list(): readonly { uri: string }[];
    delete(): void;
  };
  File: new (uri: string) => {
    size: number | null;
    modificationTime: number | null;
    type: string | null;
    text(): Promise<string>;
    /**
     * `readBytes` is synchronous up to SDK 57 and returns a promise from 58, so both are accepted.
     * `slice()` looks like the simpler route, but React Native can't build a Blob from bytes.
     */
    open(): { readBytes(length: number): Uint8Array | Promise<Uint8Array>; close(): void };
    delete(): void;
  };
};

export type FileSystemRoot = {
  id: 'document' | 'cache' | 'bundle';
  label: string;
  uri: string;
  /** The app bundle is signed and read-only, so nothing in it can be deleted. */
  readOnly: boolean;
};

export type FileStat = {
  size: number | null;
  modified: number | null;
  mimeType: string | null;
};

/**
 * `list()` builds each entry on `listAsRecords`, native-only in 57 and 58 and missing from the
 * public types. Plain `{ uri, isDirectory }` records skip a native object per entry, which matters
 * in a folder of thousands.
 */
type RecordsDirectory = { listAsRecords?: () => { uri: string; isDirectory: boolean }[] };

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function fileSystemRoots(fs: ExpoFileSystemLike): FileSystemRoot[] {
  const roots: FileSystemRoot[] = [
    { id: 'document', label: 'Documents', uri: fs.Paths.document.uri, readOnly: false },
    { id: 'cache', label: 'Cache', uri: fs.Paths.cache.uri, readOnly: false },
  ];
  // Read through a try: on web the getter has no native constant behind it.
  try {
    const bundle = fs.Paths.bundle?.uri;
    if (bundle) roots.push({ id: 'bundle', label: 'Bundle', uri: bundle, readOnly: true });
  } catch {}
  return roots;
}

/** Folders first, then by name. An unreadable folder is an error to show, not a throw. */
export function listFolder(
  fs: ExpoFileSystemLike,
  uri: string
): { entries: FileSystemEntry[]; error?: string } {
  try {
    const directory = new fs.Directory(uri);
    const records =
      (directory as RecordsDirectory).listAsRecords?.() ??
      directory
        .list()
        .map((item) => ({ uri: item.uri, isDirectory: item instanceof fs.Directory }));
    return {
      entries: sortFileEntries(
        records.map(({ uri: entryUri, isDirectory }) => ({
          uri: entryUri,
          isDirectory,
          name: nameFromUri(entryUri),
        }))
      ),
    };
  } catch (error) {
    return { entries: [], error: messageOf(error) };
  }
}

/** `null` when the file can't be read, such as one deleted since the folder was listed. */
export function statFile(fs: ExpoFileSystemLike, uri: string): FileStat | null {
  try {
    const file = new fs.File(uri);
    return { size: file.size, modified: file.modificationTime, mimeType: file.type || null };
  } catch {
    return null;
  }
}

/** The first `length` bytes, without reading the rest of the file. */
export async function readBytes(
  fs: ExpoFileSystemLike,
  uri: string,
  length: number
): Promise<Uint8Array> {
  const handle = new fs.File(uri).open();
  try {
    return await handle.readBytes(length);
  } finally {
    handle.close();
  }
}

export function readText(fs: ExpoFileSystemLike, uri: string): Promise<string> {
  return new fs.File(uri).text();
}
