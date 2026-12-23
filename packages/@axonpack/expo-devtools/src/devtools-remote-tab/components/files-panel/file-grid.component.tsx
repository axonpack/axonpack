import {
  statFile,
  type ExpoFileSystemLike,
} from '../../../features/file-system/services/read-file-system.service';
import type { FileSystemEntry } from '../../../features/file-system/utils/file-entries.util';
import { formatSize } from '../../../core/utils/format-bytes.util';

/** One page of the folder: name, size and last change. A folder opens on click, a file opens its pane. */
export function FileGrid({
  fs,
  entries,
  selected,
  onOpen,
}: {
  fs: ExpoFileSystemLike;
  entries: FileSystemEntry[];
  selected: string | null;
  onOpen: (entry: FileSystemEntry) => void;
}) {
  return (
    <div
      className="axonpack-net-grid"
      style={{ gridTemplateColumns: 'minmax(160px, 3fr) minmax(70px, 1fr) minmax(140px, 2fr)' }}>
      <div className="axonpack-net-row axonpack-net-head">
        <span>Name</span>
        <span>Size</span>
        <span>Modified</span>
      </div>
      {entries.map((entry) => {
        // Read per row, so a folder of thousands costs one page of reads.
        const stat = entry.isDirectory ? null : statFile(fs, entry.uri);
        return (
          <div
            key={entry.uri}
            className="axonpack-net-row axonpack-sqlite-row"
            data-selected={selected === entry.uri || undefined}
            onClick={() => onOpen(entry)}>
            <span title={entry.name}>
              <span
                className="axonpack-material axonpack-files-icon"
                data-material={entry.isDirectory ? 'folder' : 'insert-drive-file'}
              />
              {entry.name}
            </span>
            <span>{stat ? formatSize(stat.size ?? undefined) : ''}</span>
            <span>{stat?.modified ? new Date(stat.modified).toLocaleString() : ''}</span>
          </div>
        );
      })}
    </div>
  );
}
