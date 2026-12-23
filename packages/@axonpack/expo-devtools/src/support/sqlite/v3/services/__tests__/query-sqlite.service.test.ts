import { DatabaseSync } from 'node:sqlite';
import { PAGE_SIZE } from '../../../../../core/utils/page.util';

import {
  listTables,
  openSQLiteDatabase,
  quoteIdentifier,
  readPage,
  runQuery,
  type SQLiteClientLike,
  type SQLiteDatabaseLike,
} from '../query-sqlite.service';

/** Node's own SQLite behind the one method of `expo-sqlite` the tab calls, so errors are SQLite's. */
function openTestDatabase(): SQLiteDatabaseLike {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, avatar BLOB);
    CREATE TABLE "odd ""name""" (value);
    CREATE VIEW user_names AS SELECT name FROM users;
  `);
  const insert = db.prepare('INSERT INTO users (name) VALUES (?)');
  for (let i = 1; i <= 120; i++) insert.run(`user ${i}`);
  return {
    getAllAsync: async (source, params) => db.prepare(source).all(...params),
  };
}

describe('listTables', () => {
  it('lists tables and views with their columns, skipping sqlite_ internals', async () => {
    const { tables, error } = await listTables(openTestDatabase());

    expect(error).toBeUndefined();
    expect(tables.map((it) => [it.name, it.type])).toEqual([
      ['odd "name"', 'table'],
      ['user_names', 'view'],
      ['users', 'table'],
    ]);
    expect(tables[2].columns).toEqual([
      { name: 'id', type: 'INTEGER', notNull: false, primaryKey: true },
      { name: 'name', type: 'TEXT', notNull: true, primaryKey: false },
      { name: 'avatar', type: 'BLOB', notNull: false, primaryKey: false },
    ]);
  });
});

describe('listTables with includeInternal', () => {
  it("lists SQLite's own tables only when asked", async () => {
    const node = new DatabaseSync(':memory:');
    node.exec('CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT); CREATE TABLE sqliteish (a);');
    const db: SQLiteDatabaseLike = {
      getAllAsync: async (source, params) => node.prepare(source).all(...params),
    };

    const names = async (includeInternal: boolean) =>
      (await listTables(db, { includeInternal })).tables.map((it) => it.name);
    expect(await names(false)).toEqual(['sqliteish', 't']);
    expect(await names(true)).toEqual(['sqlite_sequence', 'sqliteish', 't']);
  });
});

describe('readPage', () => {
  it('reads one page and counts the whole table', async () => {
    const db = openTestDatabase();
    const first = await readPage(db, 'users', 0);
    const last = await readPage(db, 'users', 2);

    expect(first.total).toBe(120);
    expect(first.rows).toHaveLength(PAGE_SIZE);
    expect(first.rows[0]).toEqual({ id: 1, name: 'user 1', avatar: null });
    expect(last.rows).toHaveLength(120 - 2 * PAGE_SIZE);
  });

  it('quotes a table name that needs it', async () => {
    const page = await readPage(openTestDatabase(), 'odd "name"', 0);

    expect(page.error).toBeUndefined();
    expect(page.total).toBe(0);
  });
});

describe('runQuery', () => {
  it('returns the rows and names the columns from them', async () => {
    const result = await runQuery(
      openTestDatabase(),
      'SELECT id, upper(name) AS shout FROM users WHERE id < 3'
    );

    expect(result).toEqual({
      columns: ['id', 'shout'],
      rows: [
        { id: 1, shout: 'USER 1' },
        { id: 2, shout: 'USER 2' },
      ],
    });
  });

  it("hands back SQLite's error instead of throwing", async () => {
    const result = await runQuery(openTestDatabase(), 'SELECT * FROM nope');

    expect(result.rows).toEqual([]);
    expect(result.error).toMatch(/no such table: nope/);
  });
});

describe('quoteIdentifier', () => {
  it('doubles embedded quotes', () => {
    expect(quoteIdentifier('a"b')).toBe('"a""b"');
  });
});

describe('a nitro-sqlite connection', () => {
  it('reads rows from executeAsync', async () => {
    const node = new DatabaseSync(':memory:');
    node.exec('CREATE TABLE t (a INTEGER); INSERT INTO t VALUES (1), (2);');
    const db: SQLiteDatabaseLike = {
      executeAsync: async (sql, params = []) => ({
        rows: { _array: node.prepare(sql).all(...params) },
      }),
    };
    expect(await runQuery(db, 'SELECT a FROM t')).toEqual({
      columns: ['a'],
      rows: [{ a: 1 }, { a: 2 }],
    });
    expect((await runQuery({ executeAsync: async () => ({}) }, 'CREATE TABLE x (a)')).rows).toEqual(
      []
    );
  });

  it('reads rows through item(i) when there is no _array', async () => {
    const node = new DatabaseSync(':memory:');
    node.exec('CREATE TABLE t (a INTEGER); INSERT INTO t VALUES (1), (2);');
    const db: SQLiteDatabaseLike = {
      executeAsync: async (sql, params = []) => {
        const rows = node.prepare(sql).all(...params);
        return { rows: { length: rows.length, item: (index: number) => rows[index] } };
      },
    };
    expect((await runQuery(db, 'SELECT a FROM t')).rows).toEqual([{ a: 1 }, { a: 2 }]);
  });
});

describe('openSQLiteDatabase', () => {
  const db: SQLiteDatabaseLike = { getAllAsync: async () => [] };
  const expo = (opened: SQLiteDatabaseLike) => ({
    openDatabaseAsync: jest.fn(async () => opened),
  });

  it('opens by name with expo-sqlite, in the folder given', async () => {
    const client = expo(db);
    expect(await openSQLiteDatabase({ name: 'app.db', path: '/cache' }, client)).toEqual({ db });
    expect(client.openDatabaseAsync).toHaveBeenCalledWith('app.db', undefined, '/cache');
  });

  it('opens an independent nitro connection', async () => {
    const client = { open: jest.fn(() => db) };
    expect(await openSQLiteDatabase({ name: 'app.db', path: 'data' }, client)).toEqual({ db });
    expect(client.open).toHaveBeenCalledWith({
      name: 'app.db',
      location: 'data',
      connection: 'independent',
    });
  });

  it("prefers the database's own client, and its db over both", async () => {
    const own: SQLiteDatabaseLike = { getAllAsync: async () => [{ own: 1 }] };
    const root = expo(db);
    expect(await openSQLiteDatabase({ name: 'a.db', client: expo(own) }, root)).toEqual({
      db: own,
    });
    expect(await openSQLiteDatabase({ name: 'a.db', db: own }, root)).toEqual({ db: own });
    expect(root.openDatabaseAsync).not.toHaveBeenCalled();
  });

  it('returns an error rather than throwing', async () => {
    expect((await openSQLiteDatabase({ name: 'a.db' })).error).toMatch(/No client to open a\.db/);
    const failing: SQLiteClientLike = {
      open: () => {
        throw new Error('Database a.db is already open.');
      },
    };
    expect(await openSQLiteDatabase({ name: 'a.db' }, failing)).toEqual({
      error: 'Database a.db is already open.',
    });
  });
});
