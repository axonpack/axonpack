import type { ExpoFileSystemLike } from '../read-file-system.service';

export const DOCS = 'file:///docs/';

/**
 * An in-memory `File` / `Directory` / `Paths` over a map of paths. A key ending in `/` is a folder;
 * any other key is a file holding that text.
 */
export function fakeFileSystem(
  tree: Record<string, string>,
  options: { records?: boolean; bundle?: string } = {}
) {
  const files = new Map(Object.entries(tree));
  const handles = { open: 0 };
  const children = (uri: string) =>
    [...files.keys()].filter(
      (key) =>
        key !== uri &&
        key.startsWith(uri) &&
        !key.slice(uri.length).replace(/\/$/, '').includes('/')
    );

  class Directory {
    constructor(public uri: string) {}
    list() {
      if (!files.has(this.uri)) throw new Error(`No folder at ${this.uri}`);
      return children(this.uri).map((key) =>
        key.endsWith('/') ? new Directory(key) : new File(key)
      );
    }
    listAsRecords = options.records
      ? () => children(this.uri).map((key) => ({ uri: key, isDirectory: key.endsWith('/') }))
      : undefined;
    delete() {
      for (const key of files.keys()) if (key.startsWith(this.uri)) files.delete(key);
    }
  }

  class File {
    constructor(public uri: string) {}
    get size() {
      return files.get(this.uri)?.length ?? null;
    }
    modificationTime = 1000;
    type = 'text/plain';
    text() {
      return Promise.resolve(files.get(this.uri) ?? '');
    }
    open() {
      const bytes = new TextEncoder().encode(files.get(this.uri) ?? '');
      handles.open++;
      return {
        // Async, as in SDK 58.
        readBytes: (length: number) => Promise.resolve(bytes.slice(0, length)),
        close: () => handles.open--,
      };
    }
    delete() {
      files.delete(this.uri);
    }
  }

  const fs: ExpoFileSystemLike = {
    Paths: {
      document: { uri: DOCS },
      cache: { uri: 'file:///cache/' },
      ...(options.bundle ? { bundle: { uri: options.bundle } } : {}),
    },
    Directory,
    File,
  };
  return { fs, files, handles };
}
