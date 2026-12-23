import { DatabaseSync } from 'node:sqlite';

import { configureSQLiteClear } from '../../services/clear-sqlite-table.service';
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

it('drops a read that was running when the databases were replaced', async () => {
  const db = openTestDatabase();
  const slow: SQLiteDatabaseLike = {
    getAllAsync: async (source, params) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return db.getAllAsync(source, params);
    },
  };
  sqliteStore.setDatabases([{ name: 'slow.db', db: slow }]);
  const loading = sqliteStore.loadTables();
  sqliteStore.reset();
  await loading;

  expect(sqliteStore.getState()).toEqual(sqliteStore.getInitialState());
});

it('sets the editor to the picked table and clears the error', async () => {
  await sqliteStore.loadTables();
  expect(sqliteStore.getState().query).toBe('SELECT * FROM "notes"');

  sqliteStore.setQuery('SELECT * FROM nope');
  await sqliteStore.runQuery();
  expect(sqliteStore.getState().result?.error).toMatch(/no such table/);

  const opening = sqliteStore.openTable('tags');
  expect(sqliteStore.getState().result).toBeNull();
  await opening;
  const state = sqliteStore.getState();
  expect(state.query).toBe('SELECT * FROM "tags"');
  expect(state.result?.error).toBeUndefined();
});

it("lists SQLite's own tables only with the toggle on", async () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT); INSERT INTO t DEFAULT VALUES;');
  sqliteStore.setDatabases([
    {
      name: 'seq.db',
      db: { getAllAsync: async (source, params) => db.prepare(source).all(...params) },
    },
  ]);
  await sqliteStore.loadTables();
  expect(sqliteStore.getState().tables.map((it) => it.name)).toEqual(['t']);

  await sqliteStore.toggleInternal();
  expect(sqliteStore.getState().tables.map((it) => it.name)).toEqual(['sqlite_sequence', 't']);
  expect(sqliteStore.getState().table).toBe('t');
});

describe('clearTable', () => {
  afterEach(() => configureSQLiteClear(false));

  it('is refused without sqlite.allowClear', async () => {
    await sqliteStore.loadTables();

    expect(await sqliteStore.clearTable()).toMatch(/allowClear/);
    expect(sqliteStore.getState().total).toBe(2);
  });

  it('empties the open table once allowed', async () => {
    configureSQLiteClear(true);
    await sqliteStore.loadTables();

    expect(await sqliteStore.clearTable()).toBeUndefined();
    expect(sqliteStore.getState().total).toBe(0);
    expect(sqliteStore.getState().result?.rows).toEqual([]);
  });
});

describe('several databases', () => {
  const nitroShaped = (): SQLiteDatabaseLike => {
    const db = new DatabaseSync(':memory:');
    db.exec('CREATE TABLE other (x); INSERT INTO other VALUES (1);');
    return {
      executeAsync: async (source, params = []) => ({
        rows: { _array: db.prepare(source).all(...params) },
      }),
    };
  };
  const broken: SQLiteDatabaseLike = {
    getAllAsync: async () => {
      throw new Error('database is closed');
    },
  };

  it('switches between an expo-shaped and a nitro-shaped database', async () => {
    sqliteStore.setDatabases([
      { name: 'a.db', db: openTestDatabase() },
      { name: 'b.db', db: nitroShaped() },
    ]);
    await sqliteStore.loadTables();
    expect(sqliteStore.getState().table).toBe('notes');

    await sqliteStore.selectDatabase(1);
    const state = sqliteStore.getState();
    expect(state.tables.map((it) => it.name)).toEqual(['other']);
    expect(state.table).toBe('other');
    expect(state.query).toBe('SELECT * FROM "other"');
    expect(state.result?.rows).toEqual([{ x: 1 }]);
  });

  it("keeps one database's failure from breaking the others", async () => {
    sqliteStore.setDatabases([
      { name: 'a.db', db: broken },
      { name: 'b.db', db: nitroShaped() },
    ]);
    await sqliteStore.loadTables();
    expect(sqliteStore.getState().result?.error).toBe('database is closed');

    await sqliteStore.selectDatabase(1);
    expect(sqliteStore.getState().result?.error).toBeUndefined();
    expect(sqliteStore.getState().table).toBe('other');
  });

  it('opens a database by name on first read, once, and shows a failed open as an error', async () => {
    const opened = openTestDatabase();
    const client = { openDatabaseAsync: jest.fn(async () => opened) };
    const failing = {
      open: () => {
        throw new Error('unable to open database file');
      },
    };
    sqliteStore.setDatabases([{ name: 'broken.db', client: failing }, { name: 'app.db' }], client);

    await sqliteStore.loadTables();
    expect(sqliteStore.getState().result?.error).toBe('unable to open database file');
    expect(sqliteStore.getState().loading).toBe(false);

    await sqliteStore.selectDatabase(1);
    await sqliteStore.loadTables();
    expect(sqliteStore.getState().table).toBe('notes');
    expect(client.openDatabaseAsync).toHaveBeenCalledTimes(1);
  });

  it('numbers a repeated name', () => {
    const db = openTestDatabase();
    sqliteStore.setDatabases([
      { name: 'app.db', db },
      { name: 'app.db', db },
    ]);
    expect(sqliteStore.getState().databases.map((it) => it.name)).toEqual(['app.db', 'app.db (2)']);
  });
});

describe('a database the Files tab opens', () => {
  it('is added once, opened with sqlite.client, and listed beside the registered ones', async () => {
    const opened = openTestDatabase();
    const client = { openDatabaseAsync: jest.fn(async () => opened) };
    sqliteStore.setDatabases([{ name: 'app.db', db: openTestDatabase() }], client);

    const index = sqliteStore.addDatabase('cache.db', 'file:///docs/');
    expect(index).toBe(1);
    expect(sqliteStore.addDatabase('cache.db', 'file:///docs/')).toBe(1);
    await sqliteStore.selectDatabase(index);

    expect(client.openDatabaseAsync).toHaveBeenCalledWith('cache.db', undefined, 'file:///docs/');
    expect(sqliteStore.getState().table).toBe('notes');
  });

  it('reuses a database the app registered with its db, and numbers a same name elsewhere', () => {
    sqliteStore.setDatabases([{ name: 'app.db', db: openTestDatabase() }]);
    expect(sqliteStore.addDatabase('app.db', 'file:///docs/')).toBe(0);

    sqliteStore.setDatabases([{ name: 'app.db', path: 'file:///cache/' }]);
    expect(sqliteStore.addDatabase('app.db', 'file:///docs/')).toBe(1);
    expect(sqliteStore.getState().databases.map((it) => it.name)).toEqual(['app.db', 'app.db (2)']);
  });

  it('needs sqlite.client, which the tab keeps even with no databases registered', () => {
    sqliteStore.setDatabases([]);
    expect(sqliteStore.hasClient()).toBe(false);
    sqliteStore.setDatabases([], { openDatabaseAsync: async () => openTestDatabase() });
    expect(sqliteStore.hasClient()).toBe(true);
    expect(sqliteStore.hasDatabases()).toBe(false);
    sqliteStore.addDatabase('app.db', 'file:///docs/');
    expect(sqliteStore.hasDatabases()).toBe(true);
  });
});
