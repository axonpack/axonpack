import { folderOf, isSQLiteFile } from '../sqlite-file.util';

const base64 = (text: string) => Buffer.from(text, 'latin1').toString('base64');

describe('isSQLiteFile', () => {
  it('knows a database by its extension', () => {
    for (const name of ['app.db', 'app.sqlite', 'app.SQLITE3', 'app.db3']) {
      expect(isSQLiteFile(name)).toBe(true);
    }
    expect(isSQLiteFile('app.dbx')).toBe(false);
  });

  it('knows one named anything else by its header', () => {
    expect(isSQLiteFile('store', base64('SQLite format 3\0rest of the page'))).toBe(true);
    expect(isSQLiteFile('store', base64('SQLite format 3 but no NUL'))).toBe(false);
    expect(isSQLiteFile('store', base64('SQLite'))).toBe(false);
    expect(isSQLiteFile('store')).toBe(false);
  });
});

it('folderOf keeps the trailing slash', () => {
  expect(folderOf('file:///data/Documents/app.db')).toBe('file:///data/Documents/');
});
