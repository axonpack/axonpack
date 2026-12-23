import type { DevtoolsSupport } from '../../../core/types/devtools-support.type';
import type { FileSystemEntry } from '../utils/file-entries.util';
import { folderOf } from '../utils/sqlite-file.util';

/** The support that opens a database file in its tab: the SQLite support, once it has a client. */
export function findDatabaseOpener(supports: DevtoolsSupport[]): DevtoolsSupport | undefined {
  return supports.find(({ openDatabaseFile }) => openDatabaseFile);
}

/**
 * Puts a database file on the support's list for the session and picks it. The caller switches to
 * the support's tab.
 */
export function openFileInSQLite(support: DevtoolsSupport, entry: FileSystemEntry): Promise<void> {
  return support.openDatabaseFile?.(entry.name, folderOf(entry.uri)) ?? Promise.resolve();
}
