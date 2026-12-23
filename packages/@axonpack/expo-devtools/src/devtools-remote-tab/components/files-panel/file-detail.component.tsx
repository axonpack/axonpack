import { COPY_ATTRIBUTE } from '@axonpack/react-native-devtools-tab';
import { useState } from 'react';

import { hexDump } from '../../../core/utils/hex-dump.util';
import { REDACTED } from '../../../features/network/services/redact-network.service';
import { isFileDeleteAllowed } from '../../../features/file-system/services/delete-file.service';
import { supportsStore, useSupportsStore } from '../../../core/stores/supports.store';
import {
  findDatabaseOpener,
  openFileInSQLite,
} from '../../../features/file-system/services/open-in-sqlite.service';
import type { ExpoFileSystemLike } from '../../../features/file-system/services/read-file-system.service';
import { useFilePreview } from '../../../features/file-system/services/use-file-preview.service';
import { fileSystemStore } from '../../../features/file-system/stores/file-system.store';
import {
  fileStatLabel,
  type FileSystemEntry,
} from '../../../features/file-system/utils/file-entries.util';
import {
  isSQLiteFile,
  SQLITE_CLIENT_HINT,
} from '../../../features/file-system/utils/sqlite-file.util';
import { axonpackTabStore } from '../../stores/axonpack-tab.store';
import { TextPreview } from './text-preview.component';

/**
 * The app's file sheet as a pane beside the list: the path, the details and a preview. An image
 * comes as a data URL, since the page can't load the app's `file://` URLs.
 */
export function FileDetail({
  fs,
  entry,
  onClose,
}: {
  fs: ExpoFileSystemLike;
  entry: FileSystemEntry;
  onClose: () => void;
}) {
  const preview = useFilePreview(fs, entry, { inlineImage: true });
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const root = fileSystemStore.getRoot();
  const canDelete = isFileDeleteAllowed() && root !== undefined && !root.readOnly;
  const opener = findDatabaseOpener(useSupportsStore(supportsStore.getSupports));
  const isDatabase = preview?.state === 'ready' && isSQLiteFile(entry.name, preview.headBase64);

  // Asked in the tab, not through `Alert`, which would open on the device.
  function remove() {
    const error = fileSystemStore.deleteEntry(entry);
    if (error) setDeleteError(error);
    else onClose();
  }

  return (
    <div className="axonpack-net-detail">
      <div className="axonpack-net-detail-bar">
        <button
          className="axonpack-net-button axonpack-net-detail-close"
          data-icon="cross"
          title="Close"
          aria-label="Close"
          onClick={onClose}
        />
        <span className="axonpack-net-detail-title">{entry.name}</span>
        <span className="axonpack-net-spacer" />
        <button
          className="axonpack-net-button"
          data-icon="copy"
          title="Copy the path"
          aria-label="Copy the path"
          {...{ [COPY_ATTRIBUTE]: entry.uri }}
        />
        {isDatabase && (
          <button
            className="axonpack-net-action"
            title={opener ? undefined : SQLITE_CLIENT_HINT}
            disabled={!opener}
            onClick={() => {
              if (!opener) return;
              openFileInSQLite(opener, entry).catch(() => {});
              axonpackTabStore.select(opener.id);
            }}>
            Open in {opener?.title ?? 'SQLite'} tab
          </button>
        )}
        {canDelete && (
          <button
            className="axonpack-net-action"
            data-tone="error"
            title={`Delete ${entry.name}`}
            onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
      </div>
      {confirming && (
        <div className="axonpack-sto-confirm" role="alertdialog">
          <span>
            {deleteError ??
              `Delete "${entry.name}"${entry.isDirectory ? ' and everything in it' : ''}? This can't be undone.`}
          </span>
          <button
            className="axonpack-net-action"
            onClick={() => {
              setConfirming(false);
              setDeleteError(null);
            }}>
            Cancel
          </button>
          <button className="axonpack-net-action" data-tone="error" onClick={remove}>
            Delete
          </button>
        </div>
      )}
      <div className="axonpack-net-detail-body">
        <pre className="axonpack-net-code">{entry.uri}</pre>
        {preview?.state === 'loading' && <p className="axonpack-net-none">Reading…</p>}
        {preview?.state === 'error' && <p className="axonpack-sqlite-error">{preview.error}</p>}
        {preview?.state === 'redacted' && (
          <>
            {preview.stat && <p className="axonpack-net-none">{fileStatLabel(preview.stat)}</p>}
            <pre className="axonpack-net-code">{REDACTED}</pre>
          </>
        )}
        {preview?.state === 'ready' && (
          <>
            <p className="axonpack-net-none">{fileStatLabel(preview.stat)}</p>
            {isDatabase && !opener && <p className="axonpack-net-none">{SQLITE_CLIENT_HINT}</p>}
            {preview.kind === 'image' ? (
              preview.imageDataUrl ? (
                <img className="axonpack-files-image" src={preview.imageDataUrl} alt={entry.name} />
              ) : (
                <p className="axonpack-net-none">Too large to show here. Open it in the app.</p>
              )
            ) : preview.text !== undefined ? (
              <TextPreview name={entry.name} text={preview.text} />
            ) : (
              <>
                {preview.kind === 'text' && (
                  <p className="axonpack-net-none">Too large to show as text. The first bytes:</p>
                )}
                <pre className="axonpack-net-code axonpack-net-hex">
                  {hexDump(preview.headBase64)
                    .rows.map((row) => `${row.offset}  ${row.bytes}  ${row.ascii}`)
                    .join('\n')}
                </pre>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
