import { buildMatcher, DEFAULT_SEARCH_MODES } from '../../../../../core/utils/text-search.util';
import { visibleChanges } from '../format-zustand.util';

describe('visibleChanges', () => {
  it('keeps the rows whose store or changed path match', () => {
    const entry = (id: string, store: string, prevState: object, state: object) => ({
      id,
      timestamp: 0,
      store,
      prevState,
      state,
    });
    const entries = [
      entry('1', 'cart', { items: 0 }, { items: 1 }),
      entry('2', 'settings', { theme: 'light' }, { theme: 'dark' }),
    ];
    expect(
      visibleChanges(entries, buildMatcher({ text: 'theme', ...DEFAULT_SEARCH_MODES })).map(
        (e) => e.id
      )
    ).toEqual(['2']);
    expect(
      visibleChanges(entries, buildMatcher({ text: 'cart', ...DEFAULT_SEARCH_MODES })).map(
        (e) => e.id
      )
    ).toEqual(['1']);
    expect(visibleChanges(entries, null)).toHaveLength(2);
  });
});
