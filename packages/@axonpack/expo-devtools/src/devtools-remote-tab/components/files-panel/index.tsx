import { useEffect, useState } from 'react';

import { FileDetail } from './file-detail.component';
import { FileGrid } from './file-grid.component';
import { FILES_PANEL_CSS } from './files-panel-css.const';
import { FilesPager } from './pager.component';
import { FilesToolbar } from './toolbar.component';
import { SQLITE_PAGE_SIZE } from '../../../support/sqlite/v3/services/query-sqlite.service';
import {
  fileSystemStore,
  useFileSystemStore,
} from '../../../features/file-system/stores/file-system.store';
import type { FileSystemEntry } from '../../../features/file-system/utils/file-entries.util';
import { NETWORK_PANEL_CSS } from '../../constants/network-panel-css.const';
import { SplitResizer } from '../network-panel/split-resizer.component';
import { SQLITE_PANEL_CSS } from '../../constants/sqlite-panel-css.const';
import { STORAGE_PANEL_CSS } from '../storage-panel/storage-panel-css.const';

const LIST_WIDTH = 420;
const LIST_MIN = 160;

/**
 * The app's Files tab in Chrome's strip, over the same `fileSystemStore`: the folder and the page are
 * shared with the app. Which file is open is this surface's own.
 */
export function FilesPanel() {
  const { fs, roots, rootIndex, folderUri, entries, page, error } = useFileSystemStore();
  const [openEntry, setOpenEntry] = useState<FileSystemEntry | null>(null);
  const [listWidth, setListWidth] = useState(LIST_WIDTH);
  const [resizing, setResizing] = useState(false);

  // Read on open, as the app does.
  useEffect(() => {
    fileSystemStore.refresh();
  }, []);

  // Another folder means the open file is gone.
  const [shownFolder, setShownFolder] = useState(folderUri);
  if (folderUri !== shownFolder) {
    setShownFolder(folderUri);
    setOpenEntry(null);
  }

  if (!fs) return null;
  const shown = entries.slice(page * SQLITE_PAGE_SIZE, (page + 1) * SQLITE_PAGE_SIZE);
  const open = (entry: FileSystemEntry) =>
    entry.isDirectory ? fileSystemStore.openFolder(entry.uri) : setOpenEntry(entry);

  return (
    <div className="axonpack-net axonpack-sto">
      <style>{NETWORK_PANEL_CSS}</style>
      <style>{STORAGE_PANEL_CSS}</style>
      <style>{SQLITE_PANEL_CSS}</style>
      <style>{FILES_PANEL_CSS}</style>
      <FilesToolbar roots={roots} rootIndex={rootIndex} folderUri={folderUri} />
      {entries.length > SQLITE_PAGE_SIZE && <FilesPager page={page} total={entries.length} />}
      <div className="axonpack-net-main">
        <div
          className="axonpack-net-body"
          style={
            openEntry
              ? {
                  flex: 'none',
                  width: `max(${LIST_MIN}px, calc(${listWidth}px + var(--net-split-drag, 0px)))`,
                }
              : undefined
          }>
          {error ? (
            <p className="axonpack-sqlite-error">{error}</p>
          ) : entries.length === 0 ? (
            <p className="axonpack-net-empty">This folder is empty</p>
          ) : (
            <FileGrid fs={fs} entries={shown} selected={openEntry?.uri ?? null} onOpen={open} />
          )}
        </div>
        {openEntry && (
          <>
            <SplitResizer
              width={listWidth}
              dragging={resizing}
              onStart={() => setResizing(true)}
              onEnd={(delta) => {
                if (delta !== undefined) setListWidth((width) => Math.max(LIST_MIN, width + delta));
                setResizing(false);
              }}
            />
            <FileDetail fs={fs} entry={openEntry} onClose={() => setOpenEntry(null)} />
          </>
        )}
      </div>
    </div>
  );
}
