import { DatabaseSync } from 'node:sqlite';

import { clearSQLiteTable, configureSQLiteClear } from '../clear-sqlite-table.service';
import { runQuery, type SQLiteDatabaseLike } from '../query-sqlite.service';

function openTestDatabase(): SQLiteDatabaseLike {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE t (a); INSERT INTO t VALUES (1), (2);');
  return { getAllAsync: async (source, params) => db.prepare(source).all(...params) };
}

const count = async (db: SQLiteDatabaseLike) =>
  (await runQuery(db, 'SELECT COUNT(*) AS n FROM t')).rows[0]?.n;

afterEach(() => configureSQLiteClear(false));

it('refuses to clear unless the app opted in', async () => {
  const db = openTestDatabase();

  expect((await clearSQLiteTable(db, 't')).error).toMatch(/sqlite.allowClear/);
  expect(await count(db)).toBe(2);
});

it('deletes every row once allowed', async () => {
  const db = openTestDatabase();
  configureSQLiteClear(true);

  expect(await clearSQLiteTable(db, 't')).toEqual({});
  expect(await count(db)).toBe(0);
});
