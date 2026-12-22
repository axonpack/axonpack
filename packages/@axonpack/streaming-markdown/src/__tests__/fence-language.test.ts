import { expect, test } from 'vitest';

import { fenceLanguage } from '../utils/fence-language.util';

test('names, aliases and unknown fences', () => {
  expect(fenceLanguage('typescript')).toBe('typescript');
  expect(fenceLanguage('TS')).toBe('typescript');
  expect(fenceLanguage('py')).toBe('python');
  expect(fenceLanguage('c++')).toBe('cpp');
  expect(fenceLanguage('zsh')).toBe('bash');
  expect(fenceLanguage('klingon')).toBe('plain');
  expect(fenceLanguage(undefined)).toBe('plain');
});
