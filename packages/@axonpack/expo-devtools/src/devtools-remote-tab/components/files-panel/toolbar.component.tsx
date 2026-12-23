import {
  fileSystemStore,
  type FileSystemState,
} from '../../../features/file-system/stores/file-system.store';
import { folderPathLabel } from '../../../features/file-system/utils/file-entries.util';

/** The folder picker and where it is, flush left; Up and Refresh at the right end, as in the app. */
export function FilesToolbar({
  roots,
  rootIndex,
  folderUri,
}: Pick<FileSystemState, 'roots' | 'rootIndex' | 'folderUri'>) {
  const root = roots[rootIndex];
  const atRoot = !folderUri || !root || folderUri === root.uri;
  return (
    <div className="axonpack-net-bar" role="toolbar" aria-label="Files">
      <span className="axonpack-net-select axonpack-sto-store" title="Folder">
        <select
          aria-label="Folder"
          value={String(rootIndex)}
          onChange={(event) => fileSystemStore.selectRoot(Number(event.target.value))}>
          {roots.map(({ label }, index) => (
            <option key={label} value={String(index)}>
              {label}
            </option>
          ))}
        </select>
      </span>
      <span className="axonpack-sto-store-name" title={folderUri ?? undefined}>
        {folderUri && root ? folderPathLabel(folderUri, root) : root?.label}
      </span>
      <span className="axonpack-net-spacer" />
      <button
        className="axonpack-sto-text-button"
        title="Up one folder"
        disabled={atRoot}
        onClick={() => fileSystemStore.goUp()}>
        <span className="axonpack-material" data-material="arrow-upward" />
        Up
      </button>
      <button
        className="axonpack-sto-text-button"
        title="List the folder again"
        onClick={() => fileSystemStore.refresh()}>
        <span className="axonpack-material" data-material="refresh" />
        Refresh
      </button>
    </div>
  );
}
