import { buildMatcher, DEFAULT_SEARCH_MODES } from '../../../../../core/utils/text-search.util';
import { formatActionPreview, parseTypedAction, visibleActions } from '../format-redux.util';

describe('visibleActions', () => {
  it('keeps the rows whose type or payload match', () => {
    const entry = (id: string, action: { type: string; [key: string]: unknown }) => ({
      id,
      timestamp: 0,
      type: action.type,
      action,
      prevState: {},
      state: {},
    });
    const entries = [
      entry('1', { type: 'cart/add', payload: 'shoe' }),
      entry('2', { type: 'auth/in' }),
    ];
    expect(
      visibleActions(entries, buildMatcher({ text: 'shoe', ...DEFAULT_SEARCH_MODES })).map(
        (e) => e.id
      )
    ).toEqual(['1']);
    expect(visibleActions(entries, null)).toHaveLength(2);
  });
});

describe('parseTypedAction', () => {
  it('accepts an object with a string type', () => {
    expect(parseTypedAction('{"type":"a","payload":1}')).toEqual({
      action: { type: 'a', payload: 1 },
    });
  });

  it('says what is wrong otherwise', () => {
    expect(parseTypedAction('')).toEqual({});
    expect(parseTypedAction('{').error).toMatch(/not valid JSON/);
    expect(parseTypedAction('[]').error).toMatch(/JSON object/);
    expect(parseTypedAction('{"payload":1}').error).toMatch(/string "type"/);
  });
});

describe('formatActionPreview', () => {
  it('drops the type and is null when nothing else is there', () => {
    expect(formatActionPreview({ type: 'a' })).toBeNull();
    expect(formatActionPreview({ type: 'a', payload: undefined })).toBeNull();
    expect(formatActionPreview({ type: 'a', payload: 1 })).toBe('{"payload":1}');
  });
});
