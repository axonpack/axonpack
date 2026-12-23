import { sqliteStore } from '../../../support/sqlite/v3/stores/sqlite.store';
import type { FileSystemEntry } from '../utils/file-entries.util';
import { folderOf } from '../utils/sqlite-file.util';

/**
 * Puts a database file on the SQLite tab's list for the session and picks it. The caller switches to
 * the tab, since the app's panel and the DevTools tab each keep their own.
 */
export function openFileInSQLite(entry: FileSystemEntry): Promise<void> {
  return sqliteStore.selectDatabase(sqliteStore.addDatabase(entry.name, folderOf(entry.uri)));
}
