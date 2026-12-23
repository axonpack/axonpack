import { columnTypeLabel, rowCountLabel } from '../table-summary.util';

it('labels a column by its declared type', () => {
  expect(columnTypeLabel({ type: 'TEXT', notNull: true })).toBe('TEXT NOT NULL');
  expect(columnTypeLabel({ type: 'INTEGER', notNull: false })).toBe('INTEGER');
  expect(columnTypeLabel({})).toBe('');
});

it('counts rows', () => {
  expect(rowCountLabel(1)).toBe('1 row');
  expect(rowCountLabel(0)).toBe('0 rows');
});
