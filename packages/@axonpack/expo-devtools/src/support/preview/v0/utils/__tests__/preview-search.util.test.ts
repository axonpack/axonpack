import { matchesPreviewSearch } from '../preview-search.util';

const row = { id: 'pr-42', entry: { title: 'Checkout fix', branch: 'feat/Pay' } };

describe('matchesPreviewSearch', () => {
  it('matches the title, id or branch in any case, and everything when empty', () => {
    expect(matchesPreviewSearch(row, 'checkout')).toBe(true);
    expect(matchesPreviewSearch(row, 'PR-4')).toBe(true);
    expect(matchesPreviewSearch(row, 'pay')).toBe(true);
    expect(matchesPreviewSearch(row, '  ')).toBe(true);
    expect(matchesPreviewSearch(row, 'login')).toBe(false);
    expect(matchesPreviewSearch({ id: 'x', entry: { branch: null } }, 'x')).toBe(true);
  });
});
