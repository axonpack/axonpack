import { configureFileDelete, deleteFileEntry } from '../delete-file.service';
import { fileSystemRoots } from '../read-file-system.service';
import { DOCS, fakeFileSystem } from '../__mocks__/fake-file-system';

const TREE = { [DOCS]: '', [`${DOCS}a.txt`]: 'a', [`${DOCS}sub/`]: '', [`${DOCS}sub/b.txt`]: 'b' };
const file = { uri: `${DOCS}a.txt`, name: 'a.txt', isDirectory: false };
const folder = { uri: `${DOCS}sub/`, name: 'sub', isDirectory: true };

afterEach(() => configureFileDelete(false));

it('refuses unless the app allowed it', () => {
  const { fs, files } = fakeFileSystem(TREE);
  expect(deleteFileEntry(fs, fileSystemRoots(fs)[0], file).error).toMatch(/allowDelete/);
  expect(files.has(file.uri)).toBe(true);
});

it('refuses anything in a read-only root', () => {
  configureFileDelete(true);
  const { fs, files } = fakeFileSystem(TREE, { bundle: DOCS });
  expect(deleteFileEntry(fs, fileSystemRoots(fs)[2], file).error).toMatch(/read-only/);
  expect(files.has(file.uri)).toBe(true);
});

it('deletes a file, or a folder with what is in it', () => {
  configureFileDelete(true);
  const { fs, files } = fakeFileSystem(TREE);
  const root = fileSystemRoots(fs)[0];
  expect(deleteFileEntry(fs, root, file)).toEqual({});
  expect(deleteFileEntry(fs, root, folder)).toEqual({});
  expect([...files.keys()]).toEqual([DOCS]);
});
