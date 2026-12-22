import { DatabaseSync } from 'node:sqlite';

import type { SQLiteDatabaseLike } from '../../services/query-sqlite.service';
import { sqliteStore } from '../sqlite.store';

function openTestDatabase(): SQLiteDatabaseLike {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT);
    CREATE TABLE tags (name TEXT);
    INSERT INTO notes (body) VALUES ('first'), ('second');
  `);
  return {
    getAllAsync: async (source, params) => db.prepare(source).all(...params),
  };
}

beforeEach(() => {
  sqliteStore.reset();
  sqliteStore.setDatabases([{ name: 'test.db', db: openTestDatabase() }]);
});

it('opens the first table on load', async () => {
  await sqliteStore.loadTables();

  const state = sqliteStore.getState();
  expect(state.tables.map((it) => it.name)).toEqual(['notes', 'tags']);
  expect(state.table).toBe('notes');
  expect(state.total).toBe(2);
  expect(state.result?.rows).toHaveLength(2);
});

it('keeps the open table across a refresh', async () => {
  await sqliteStore.loadTables();
  await sqliteStore.openTable('tags');
  await sqliteStore.loadTables();

  expect(sqliteStore.getState().table).toBe('tags');
});

it("shows SQLite's error for a bad query and keeps the tab usable", async () => {
  await sqliteStore.loadTables();
  sqliteStore.setQuery('SELEC nonsense');
  await sqliteStore.runQuery();

  const state = sqliteStore.getState();
  expect(state.table).toBeNull();
  expect(state.result?.error).toMatch(/syntax error/);
  expect(state.loading).toBe(false);

  await sqliteStore.openTable('notes');
  expect(sqliteStore.getState().result?.error).toBeUndefined();
});

it('lists a table the query just created', async () => {
  await sqliteStore.loadTables();
  sqliteStore.setQuery('CREATE TABLE added (x)');
  await sqliteStore.runQuery();

  expect(sqliteStore.getState().tables.map((it) => it.name)).toContain('added');
});

it('drops a read that finished after a newer one started', async () => {
  const db = openTestDatabase();
  const slowNotes: SQLiteDatabaseLike = {
    getAllAsync: async (source, params) => {
      if (source.includes('"notes"')) await new Promise((resolve) => setTimeout(resolve, 20));
      return db.getAllAsync(source, params);
    },
  };
  sqliteStore.setDatabases([{ name: 'test.db', db: slowNotes }]);
  await sqliteStore.loadTables();
  await sqliteStore.openTable('tags');

  const slow = sqliteStore.openTable('notes');
  await sqliteStore.openTable('tags');
  await slow;

  const state = sqliteStore.getState();
  expect(state.table).toBe('tags');
  expect(state.total).toBe(0);
});
