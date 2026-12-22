import { isTreeValue, parseStoredJson } from '../stored-json.util';

describe('parseStoredJson', () => {
  it('returns null for anything unparseable', () => {
    expect(parseStoredJson('{oops')).toBeNull();
  });

  it('parses a container', () => {
    expect(parseStoredJson('{"a":[1]}')).toEqual({ a: [1] });
  });
});

describe('isTreeValue', () => {
  it('is true only for something with children to expand', () => {
    expect(isTreeValue({ a: 1 })).toBe(true);
    expect(isTreeValue([1])).toBe(true);
    expect(isTreeValue('a')).toBe(false);
    expect(isTreeValue(null)).toBe(false);
  });
});
