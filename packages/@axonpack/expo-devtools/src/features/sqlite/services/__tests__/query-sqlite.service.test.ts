import { DatabaseSync } from 'node:sqlite';

import {
  listTables,
  quoteIdentifier,
  readPage,
  runQuery,
  SQLITE_PAGE_SIZE,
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
    expect(first.rows).toHaveLength(SQLITE_PAGE_SIZE);
    expect(first.rows[0]).toEqual({ id: 1, name: 'user 1', avatar: null });
    expect(last.rows).toHaveLength(120 - 2 * SQLITE_PAGE_SIZE);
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
