import { createAxonStore } from '../../../core/stores/axon.store';
import { deleteFileEntry } from '../services/delete-file.service';
import {
  fileSystemRoots,
  listFolder,
  type ExpoFileSystemLike,
  type FileSystemRoot,
} from '../services/read-file-system.service';
import { lastPageOf } from '../../../support/sqlite/v3/utils/table-summary.util';
import { parentUri, type FileSystemEntry } from '../utils/file-entries.util';
import type { ShareFile } from '../utils/share-file.util';

export type FileSystemState = {
  /** Set once, at start, and only when the devtools are enabled. `null` hides the tab. */
  fs: ExpoFileSystemLike | null;
  share: ShareFile | undefined;
  roots: FileSystemRoot[];
  rootIndex: number;
  /** The folder on screen. */
  folderUri: string | null;
  entries: FileSystemEntry[];
  page: number;
  error: string | null;
};

const initial: FileSystemState = {
  fs: null,
  share: undefined,
  roots: [],
  rootIndex: 0,
  folderUri: null,
  entries: [],
  page: 0,
  error: null,
};

/**
 * A store rather than view state so the folder and page survive switching tabs, and so the app's
 * tab and the React Native DevTools tab show the same folder.
 */
export const fileSystemStore = createAxonStore(initial, (set, get) => {
  /** Listing is synchronous, so there is no race to guard as SQLite has. */
  function load(folderUri: string, page = 0) {
    const { fs } = get();
    if (!fs) return;
    const { entries, error } = listFolder(fs, folderUri);
    // A page past the end, after files went away, would show nothing.
    set({
      folderUri,
      entries,
      page: Math.min(page, lastPageOf(entries.length)),
      error: error ?? null,
    });
  }

  const root = () => get().roots[get().rootIndex];

  return {
    setFileSystem: (fs: ExpoFileSystemLike, share?: ShareFile) =>
      set({ ...initial, fs, share, roots: fileSystemRoots(fs) }),
    /** Whether the app registered a file system, which is what shows the tab. */
    hasFileSystem: () => get().fs !== null,
    getRoot: root,
    /** Opens the current folder again, or the first root's on the first visit. */
    refresh: () => {
      const uri = get().folderUri ?? root()?.uri;
      if (uri) load(uri, get().page);
    },
    selectRoot: (rootIndex: number) => {
      const uri = get().roots[rootIndex]?.uri;
      if (!uri) return;
      set({ rootIndex });
      load(uri);
    },
    openFolder: (uri: string) => load(uri),
    /** One folder up. The tab never leaves the root it is in. */
    goUp: () => {
      const { folderUri } = get();
      const up = folderUri && root() ? parentUri(folderUri, root()!.uri) : null;
      if (up) load(up);
    },
    setPage: (page: number) => set({ page }),
    /** Deletes, if `fileSystem.allowDelete` lets it, and lists the folder again. */
    deleteEntry: (entry: FileSystemEntry): string | undefined => {
      const { fs, folderUri } = get();
      const current = root();
      if (!fs || !current || !folderUri) return undefined;
      const { error } = deleteFileEntry(fs, current, entry);
      if (error) return error;
      load(folderUri, get().page);
      return undefined;
    },
    reset: () => set(initial, true),
  };
});

export const useFileSystemStore = fileSystemStore.useStore;
