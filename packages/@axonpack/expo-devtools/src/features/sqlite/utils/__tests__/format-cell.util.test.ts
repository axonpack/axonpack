import { DatabaseSync } from 'node:sqlite';

import { runQuery, type SQLiteDatabaseLike } from '../../services/query-sqlite.service';
import { formatCell } from '../format-cell.util';
import { sqliteRowsCsv } from '../sqlite-csv.util';
import { sqliteRowJson } from '../sqlite-json.util';

it('labels a BLOB from either driver by its length', () => {
  expect(formatCell(new Uint8Array(4))).toBe('<blob 4 bytes>');
  expect(formatCell(new ArrayBuffer(2))).toBe('<blob 2 bytes>');
  expect(formatCell(null)).toBe('NULL');
  expect(formatCell(0)).toBe('0');
});

it('labels a BLOB that a nitro-shaped connection returns as an ArrayBuffer', async () => {
  const node = new DatabaseSync(':memory:');
  node.exec("CREATE TABLE t (data BLOB); INSERT INTO t VALUES (x'010203');");
  const db: SQLiteDatabaseLike = {
    executeAsync: async (sql, params = []) => ({
      rows: {
        _array: node
          .prepare(sql)
          .all(...params)
          .map((row) => ({ data: (row.data as Uint8Array).slice().buffer })),
      },
    }),
  };
  const [row] = (await runQuery(db, 'SELECT data FROM t')).rows;

  expect(row.data).toBeInstanceOf(ArrayBuffer);
  expect(formatCell(row.data)).toBe('<blob 3 bytes>');
  expect(JSON.parse(sqliteRowJson(row))).toEqual({ data: '<blob 3 bytes>' });
  expect(sqliteRowsCsv(['data'], [row])).toBe('data\r\n<blob 3 bytes>');
});
