import { OVERRIDE_URL_KEY_SCRIPT, overrideUrlKey } from '../override-url-key.util';

// eslint-disable-next-line no-new-func
const pageKey = new Function(`${OVERRIDE_URL_KEY_SCRIPT}; return overrideUrlKey;`)() as (
  url: string
) => string;

const same: [string, string][] = [
  ['https://api.test/a?a=1&b=2', 'https://api.test/a?b=2&a=1'],
  ['https://api.test/a?a=1&a=2&b=3', 'https://api.test/a?b=3&a=2&a=1'],
  ['https://api.test/a', 'https://api.test/a'],
  ['https://api.test/a?x=1#top', 'https://api.test/a?x=1#top'],
];

const different: [string, string][] = [
  ['https://api.test/a?a=1&b=2', 'https://api.test/a?a=1'],
  ['https://api.test/a?a=1', 'https://api.test/a?a=1&b=2'],
  ['https://api.test/a?a=1&b=2', 'https://api.test/a?a=1&b=3'],
  ['https://api.test/a?a=1&a=1', 'https://api.test/a?a=1'],
  ['https://api.test/a?a=1', 'https://api.test/b?a=1'],
  ['https://api.test/a?a=1', 'http://api.test/a?a=1'],
  ['https://api.test/a?a=1', 'https://other.test/a?a=1'],
  ['https://api.test/a?a=1', 'https://api.test/a'],
  ['https://api.test/a?A=1', 'https://api.test/a?a=1'],
];

describe.each([
  ['in the app', overrideUrlKey],
  ['in the page script', pageKey],
])('overrideUrlKey %s', (_where, key) => {
  it.each(same)('matches %s and %s', (a, b) => expect(key(a)).toBe(key(b)));
  it.each(different)('keeps %s and %s apart', (a, b) => expect(key(a)).not.toBe(key(b)));
});

it('gives the same key on both sides', () => {
  for (const [a, b] of [...same, ...different]) {
    expect(pageKey(a)).toBe(overrideUrlKey(a));
    expect(pageKey(b)).toBe(overrideUrlKey(b));
  }
});
