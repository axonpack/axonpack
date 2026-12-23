import { decodeBase64ToBytes } from '../../../core/utils/base64.util';

const SQLITE_EXTENSION = /\.(db|sqlite|sqlite3|db3)$/i;

export const SQLITE_CLIENT_HINT = 'Add the SQLite support with a client to open this in its tab.';

/** The 16 bytes every SQLite database file starts with. */
const SQLITE_HEADER = 'SQLite format 3\0';

/** A SQLite database file, by its name or, for one named anything else, by its first bytes. */
export function isSQLiteFile(name: string, headBase64?: string): boolean {
  if (SQLITE_EXTENSION.test(name)) return true;
  if (!headBase64) return false;
  const head = decodeBase64ToBytes(headBase64);
  if (head.length < SQLITE_HEADER.length) return false;
  for (let i = 0; i < SQLITE_HEADER.length; i++) {
    if (head[i] !== SQLITE_HEADER.charCodeAt(i)) return false;
  }
  return true;
}

/** The folder holding a file, as the SQLite drivers take it beside the file's name. */
export function folderOf(uri: string): string {
  return uri.slice(0, uri.lastIndexOf('/') + 1);
}
