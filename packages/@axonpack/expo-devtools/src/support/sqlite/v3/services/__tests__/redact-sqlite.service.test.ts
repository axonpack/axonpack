import { DatabaseSync } from 'node:sqlite';

import { configureStorageRedaction } from '../../../../../features/storage/services/redact-storage.service';
import { readPage, runQuery, type SQLiteDatabaseLike } from '../query-sqlite.service';
import { redactSQLiteRow } from '../redact-sqlite.service';

function openTestDatabase(): SQLiteDatabaseLike {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE keyval (key TEXT PRIMARY KEY, value TEXT);
    INSERT INTO keyval VALUES ('authToken', 'abc'), ('theme', 'dark');
    CREATE TABLE users (id INTEGER, name TEXT, password TEXT);
    INSERT INTO users VALUES (1, 'ann', 'hunter2'), (2, 'bob', NULL);
  `);
  return { getAllAsync: async (source, params) => db.prepare(source).all(...params) };
}

beforeEach(() => configureStorageRedaction({ keys: ['authToken', /^pass/i] }));
afterAll(() => configureStorageRedaction({}));

it('redacts a column whose name matches, leaving NULL alone', async () => {
  const { rows } = await readPage(openTestDatabase(), 'users', 0);

  expect(rows).toEqual([
    { id: 1, name: 'ann', password: '[redacted]' },
    { id: 2, name: 'bob', password: null },
  ]);
});

it('redacts the rest of a key-value row whose key matches', async () => {
  const { rows } = await runQuery(openTestDatabase(), 'SELECT * FROM keyval ORDER BY key');

  expect(rows).toEqual([
    { key: 'authToken', value: '[redacted]' },
    { key: 'theme', value: 'dark' },
  ]);
});

it('matches the key column without regard to case', () => {
  expect(redactSQLiteRow({ KEY: 'AUTHTOKEN', v: 1 })).toEqual({
    KEY: 'AUTHTOKEN',
    v: '[redacted]',
  });
});

it('hands back the same row when nothing matches', () => {
  const row = { id: 1, name: 'ann' };
  expect(redactSQLiteRow(row)).toBe(row);
});

it('redacts nothing until keys are listed', async () => {
  configureStorageRedaction({});
  const { rows } = await readPage(openTestDatabase(), 'users', 0);

  expect(rows[0]).toEqual({ id: 1, name: 'ann', password: 'hunter2' });
});
