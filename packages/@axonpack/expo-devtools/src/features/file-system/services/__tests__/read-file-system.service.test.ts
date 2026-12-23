import {
  fileSystemRoots,
  listFolder,
  readBytes,
  readText,
  statFile,
} from '../read-file-system.service';
import { DOCS, fakeFileSystem } from '../__mocks__/fake-file-system';

const TREE = {
  [DOCS]: '',
  [`${DOCS}b.txt`]: 'hello',
  [`${DOCS}sub/`]: '',
  [`${DOCS}sub/c.txt`]: 'x',
};

describe('fileSystemRoots', () => {
  it('offers documents and cache, and the bundle read-only when there is one', () => {
    expect(fileSystemRoots(fakeFileSystem(TREE).fs).map((root) => root.id)).toEqual([
      'document',
      'cache',
    ]);
    const roots = fileSystemRoots(fakeFileSystem(TREE, { bundle: 'file:///app/' }).fs);
    expect(roots[2]).toMatchObject({ id: 'bundle', readOnly: true });
  });

  it('leaves the bundle out when reading it throws, as on web', () => {
    const { fs } = fakeFileSystem(TREE);
    Object.defineProperty(fs.Paths, 'bundle', {
      get() {
        throw new Error('no native constant');
      },
    });
    expect(fileSystemRoots(fs)).toHaveLength(2);
  });
});

describe('listFolder', () => {
  it('lists folders first, through either listing API', () => {
    for (const records of [true, false]) {
      const { entries } = listFolder(fakeFileSystem(TREE, { records }).fs, DOCS);
      expect(entries).toEqual([
        { uri: `${DOCS}sub/`, isDirectory: true, name: 'sub' },
        { uri: `${DOCS}b.txt`, isDirectory: false, name: 'b.txt' },
      ]);
    }
  });

  it('returns a folder it cannot read as an error', () => {
    expect(listFolder(fakeFileSystem(TREE).fs, 'file:///gone/')).toEqual({
      entries: [],
      error: 'No folder at file:///gone/',
    });
  });
});

describe('reading a file', () => {
  const { fs, handles } = fakeFileSystem(TREE);

  it('reads size, date and type', () => {
    expect(statFile(fs, `${DOCS}b.txt`)).toEqual({
      size: 5,
      modified: 1000,
      mimeType: 'text/plain',
    });
  });

  it('reads only the first bytes asked for', async () => {
    expect(Array.from(await readBytes(fs, `${DOCS}b.txt`, 2))).toEqual([0x68, 0x65]);
    expect(handles.open).toBe(0);
  });

  it('reads the whole text', async () => {
    expect(await readText(fs, `${DOCS}b.txt`)).toBe('hello');
  });
});
