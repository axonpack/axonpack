import { DatabaseSync } from 'node:sqlite';

import { configureStorageRedaction } from '../../../../../features/storage/services/redact-storage.service';
import { exportSQLiteTable, readAllRows } from '../export-sqlite-table.service';
import { listTables, type SQLiteDatabaseLike } from '../query-sqlite.service';

function openTestDatabase(): SQLiteDatabaseLike {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT, secret TEXT, data BLOB);
    CREATE TABLE empty (a, b);
  `);
  const insert = db.prepare('INSERT INTO notes (body, secret, data) VALUES (?, ?, ?)');
  for (let i = 1; i <= 1234; i++) insert.run(`note ${i}`, 's', null);
  db.prepare('UPDATE notes SET body = ?, data = ? WHERE id = 1').run(
    'a, "quoted"\nline',
    new Uint8Array(3)
  );
  return { getAllAsync: async (source, params) => db.prepare(source).all(...params) };
}

async function table(db: SQLiteDatabaseLike, name: string) {
  return (await listTables(db)).tables.find((it) => it.name === name)!;
}

beforeEach(() => configureStorageRedaction({ keys: ['secret'] }));
afterAll(() => configureStorageRedaction({}));

it('reads every row across pages', async () => {
  const { rows, error } = await readAllRows(openTestDatabase(), 'notes');

  expect(error).toBeUndefined();
  expect(rows).toHaveLength(1234);
  expect(rows.at(-1)?.id).toBe(1234);
});

it('exports CSV with a header, quoting, redaction and blob labels', async () => {
  const db = openTestDatabase();
  const { text } = await exportSQLiteTable(db, await table(db, 'notes'), 'csv');
  const lines = text.split('\r\n');

  expect(lines[0]).toBe('id,body,secret,data');
  expect(lines[1]).toBe('1,"a, ""quoted""\nline",[redacted],<blob 3 bytes>');
  expect(lines[2]).toBe('2,note 2,[redacted],');
  expect(lines).toHaveLength(1235);
});

it('exports JSON the same way', async () => {
  const db = openTestDatabase();
  const rows = JSON.parse((await exportSQLiteTable(db, await table(db, 'notes'), 'json')).text);

  expect(rows).toHaveLength(1234);
  expect(rows[0]).toEqual({
    id: 1,
    body: 'a, "quoted"\nline',
    secret: '[redacted]',
    data: '<blob 3 bytes>',
  });
});

it('exports the header of an empty table', async () => {
  const db = openTestDatabase();
  expect((await exportSQLiteTable(db, await table(db, 'empty'), 'csv')).text).toBe('a,b');
});

it("hands back SQLite's error", async () => {
  const db = openTestDatabase();
  const gone = { name: 'gone', type: 'table' as const, columns: [] };
  expect((await exportSQLiteTable(db, gone, 'json')).error).toMatch(/no such table/);
});
