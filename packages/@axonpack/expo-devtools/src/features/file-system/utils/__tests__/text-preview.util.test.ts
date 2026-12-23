import { textPreviewFor } from '../text-preview.util';

describe('textPreviewFor', () => {
  it('draws a JSON object or array as a tree', () => {
    expect(textPreviewFor('profile.json', '{"id":1}')).toEqual({
      kind: 'json',
      value: { id: 1 },
    });
    expect(textPreviewFor('list.JSON', '[1,2]')).toEqual({
      kind: 'json',
      value: [1, 2],
    });
  });

  it('falls back to highlighted JSON when it will not parse, or is a bare value', () => {
    expect(textPreviewFor('broken.json', '{"id":')).toEqual({
      kind: 'code',
      language: 'json',
    });
    expect(textPreviewFor('count.json', '42')).toEqual({
      kind: 'code',
      language: 'json',
    });
  });

  it('draws XML as a tree, and broken XML as highlighted text', () => {
    expect(textPreviewFor('feed.xml', '<a><b>1</b></a>')).toEqual({
      kind: 'xml',
    });
    expect(textPreviewFor('feed.xml', '<a><b>')).toEqual({
      kind: 'code',
      language: 'xml',
    });
  });

  it('highlights code by its extension', () => {
    expect(textPreviewFor('app.ts', 'const a = 1;')).toEqual({
      kind: 'code',
      language: 'typescript',
    });
    expect(textPreviewFor('App.tsx', '<View />')).toEqual({
      kind: 'code',
      language: 'tsx',
    });
    expect(textPreviewFor('style.css', 'a{}')).toEqual({
      kind: 'code',
      language: 'css',
    });
    expect(textPreviewFor('notes.md', '# Hi')).toEqual({
      kind: 'code',
      language: 'markdown',
    });
    expect(textPreviewFor('run.sh', 'echo hi')).toEqual({
      kind: 'code',
      language: 'bash',
    });
    expect(textPreviewFor('config.yml', 'a: 1')).toEqual({
      kind: 'code',
      language: 'yaml',
    });
    expect(textPreviewFor('schema.sql', 'SELECT 1')).toEqual({
      kind: 'code',
      language: 'sql',
    });
  });

  it('draws JSON in a file with no extension as a tree', () => {
    expect(textPreviewFor('session', '  {"token":1}')).toEqual({
      kind: 'json',
      value: { token: 1 },
    });
    expect(textPreviewFor('cache', '[1,2]')).toEqual({ kind: 'json', value: [1, 2] });
  });

  it('keeps a file with no extension plain when its JSON will not parse', () => {
    expect(textPreviewFor('session', '{"token":')).toEqual({ kind: 'code', language: 'plain' });
    expect(textPreviewFor('notes', 'hello')).toEqual({ kind: 'code', language: 'plain' });
  });

  it('lets an extension win over the content', () => {
    expect(textPreviewFor('hello.txt', '{"a":1}')).toEqual({ kind: 'code', language: 'plain' });
    expect(textPreviewFor('.env', '{"a":1}')).toEqual({ kind: 'code', language: 'plain' });
  });
});
