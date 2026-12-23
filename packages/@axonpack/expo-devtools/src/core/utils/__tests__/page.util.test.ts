import { lastPageOf, pageLabel } from '../page.util';

it('pages 50 rows at a time', () => {
  expect(pageLabel(0, 0)).toBe('0 rows');
  expect(pageLabel(0, 120)).toBe('1 to 50 of 120');
  expect(pageLabel(2, 120)).toBe('101 to 120 of 120');
  expect(lastPageOf(0)).toBe(0);
  expect(lastPageOf(50)).toBe(0);
  expect(lastPageOf(120)).toBe(2);
});
