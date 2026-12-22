import { describeColumns, lastPageOf, pageLabel, rowCountLabel } from '../table-summary.util';

it('describes each column with its type and constraints', () => {
  expect(
    describeColumns({
      name: 'notes',
      type: 'table',
      columns: [
        { name: 'id', type: 'INTEGER', primaryKey: true, notNull: false },
        { name: 'body', type: 'TEXT', primaryKey: false, notNull: true },
        { name: 'extra', type: '', primaryKey: false, notNull: false },
      ],
    })
  ).toBe('id INTEGER PK · body TEXT NOT NULL · extra ');
});

it('pages 50 rows at a time', () => {
  expect(pageLabel(0, 0)).toBe('0 rows');
  expect(pageLabel(0, 120)).toBe('1 to 50 of 120');
  expect(pageLabel(2, 120)).toBe('101 to 120 of 120');
  expect(lastPageOf(0)).toBe(0);
  expect(lastPageOf(50)).toBe(0);
  expect(lastPageOf(120)).toBe(2);
});

it('counts rows', () => {
  expect(rowCountLabel(1)).toBe('1 row');
  expect(rowCountLabel(0)).toBe('0 rows');
});
