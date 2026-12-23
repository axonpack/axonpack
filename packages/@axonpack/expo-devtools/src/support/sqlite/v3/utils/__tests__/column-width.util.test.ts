import { columnWidths } from '../column-width.util';

const notes = [
  { name: 'id', type: 'INTEGER', primaryKey: true },
  { name: 'user_id', type: 'INTEGER' },
  { name: 'body', type: 'TEXT' },
  { name: 'created_at', type: 'TEXT' },
];

it('keeps numbers narrow and text wider when the columns do not fit', () => {
  expect(columnWidths(notes, 300)).toEqual([80, 80, 150, 170]);
});

it('never cuts a name shorter than itself, and caps a long one', () => {
  const [long, wide] = columnWidths(
    [{ name: 'a_rather_long_integer_name', type: 'INTEGER' }, { name: 'x'.repeat(80) }],
    0
  );
  expect(long).toBeGreaterThan(80);
  expect(wide).toBe(240);
});

it('shares spare width in the same proportions so the grid fills the panel', () => {
  const widths = columnWidths(notes, 920);
  expect(widths.reduce((sum, width) => sum + width, 0)).toBeCloseTo(920);
  expect(widths[2]! / widths[0]!).toBeCloseTo(150 / 80);
  expect(widths[3]!).toBeGreaterThan(widths[2]!);
});

it('treats an untyped column, as a typed query has, as text', () => {
  expect(columnWidths([{ name: 'n' }], 0)).toEqual([150]);
});
