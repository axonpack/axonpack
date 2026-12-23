import {
  fileStatLabel,
  folderPathLabel,
  nameFromUri,
  parentUri,
  previewKind,
  sortFileEntries,
} from '../file-entries.util';

const ROOT = 'file:///data/app/files/';

describe('nameFromUri', () => {
  it('takes the last segment, folder or file, and decodes it', () => {
    expect(nameFromUri(`${ROOT}notes/my%20file.txt`)).toBe('my file.txt');
    expect(nameFromUri(`${ROOT}notes/`)).toBe('notes');
  });

  it('keeps a segment that is not valid percent-encoding', () => {
    expect(nameFromUri(`${ROOT}100%.txt`)).toBe('100%.txt');
  });
});

describe('parentUri', () => {
  it('goes one folder up', () => {
    expect(parentUri(`${ROOT}a/b/`, ROOT)).toBe(`${ROOT}a/`);
    expect(parentUri(`${ROOT}a/`, ROOT)).toBe(ROOT);
  });

  it('never leaves the root', () => {
    expect(parentUri(ROOT, ROOT)).toBeNull();
    expect(parentUri('file:///data/app/files', ROOT)).toBeNull();
  });
});

describe('sortFileEntries', () => {
  it('puts folders first, then sorts by name ignoring case', () => {
    const sorted = sortFileEntries([
      { name: 'b.txt', uri: 'b', isDirectory: false },
      { name: 'Zed', uri: 'z', isDirectory: true },
      { name: 'A.txt', uri: 'a', isDirectory: false },
      { name: 'cache', uri: 'c', isDirectory: true },
    ]);
    expect(sorted.map((entry) => entry.name)).toEqual(['cache', 'Zed', 'A.txt', 'b.txt']);
  });
});

describe('previewKind', () => {
  const text = new Uint8Array([0x68, 0x69]);
  const binary = new Uint8Array([0x00, 0x01]);

  it('shows images, but not SVG, which Image cannot draw', () => {
    expect(previewKind('image/png', binary)).toBe('image');
    expect(previewKind('image/svg+xml', text)).toBe('text');
  });

  it('tells text from binary by a NUL byte', () => {
    expect(previewKind(null, text)).toBe('text');
    expect(previewKind('application/octet-stream', binary)).toBe('binary');
  });
});

describe('fileStatLabel', () => {
  it('leaves out what the platform did not give', () => {
    expect(fileStatLabel({ size: 2048, mimeType: null, modified: null })).toBe('2.0 KB');
  });
});

describe('folderPathLabel', () => {
  const root = { label: 'Documents', uri: ROOT };

  it('names the folder under its root', () => {
    expect(folderPathLabel(ROOT, root)).toBe('Documents');
    expect(folderPathLabel(`${ROOT}notes/my%20day/`, root)).toBe('Documents/notes/my day');
  });
});
