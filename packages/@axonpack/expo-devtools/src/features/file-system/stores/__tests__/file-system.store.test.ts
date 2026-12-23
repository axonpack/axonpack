import { DOCS, fakeFileSystem } from '../../services/__mocks__/fake-file-system';
import { configureFileDelete } from '../../services/delete-file.service';
import { fileSystemStore } from '../file-system.store';

function seed(count: number) {
  const tree: Record<string, string> = {
    [DOCS]: '',
    [`${DOCS}sub/`]: '',
    [`${DOCS}sub/c.txt`]: 'c',
  };
  for (let i = 0; i < count; i++) tree[`${DOCS}f${String(i).padStart(3, '0')}.txt`] = 'x';
  return fakeFileSystem(tree);
}

beforeEach(() => fileSystemStore.reset());
afterEach(() => configureFileDelete(false));

it('is hidden until a file system is registered', () => {
  expect(fileSystemStore.hasFileSystem()).toBe(false);
  fileSystemStore.setFileSystem(seed(0).fs);
  expect(fileSystemStore.hasFileSystem()).toBe(true);
});

it('opens the first root on the first refresh', () => {
  fileSystemStore.setFileSystem(seed(1).fs);
  fileSystemStore.refresh();
  const state = fileSystemStore.getState();
  expect(state.folderUri).toBe(DOCS);
  expect(state.entries.map((it) => it.name)).toEqual(['sub', 'f000.txt']);
});

it('goes into a folder and back up, never above the root', () => {
  fileSystemStore.setFileSystem(seed(0).fs);
  fileSystemStore.refresh();
  fileSystemStore.openFolder(`${DOCS}sub/`);
  expect(fileSystemStore.getState().entries.map((it) => it.name)).toEqual(['c.txt']);
  fileSystemStore.goUp();
  expect(fileSystemStore.getState().folderUri).toBe(DOCS);
  fileSystemStore.goUp();
  expect(fileSystemStore.getState().folderUri).toBe(DOCS);
});

it('switches root at its top folder', () => {
  fileSystemStore.setFileSystem(seed(0).fs);
  fileSystemStore.refresh();
  fileSystemStore.openFolder(`${DOCS}sub/`);
  fileSystemStore.selectRoot(1);
  expect(fileSystemStore.getState()).toMatchObject({ rootIndex: 1, folderUri: 'file:///cache/' });
});

it('keeps the page on refresh, and pulls it back when the folder shrank', () => {
  const { fs, files } = seed(120);
  fileSystemStore.setFileSystem(fs);
  fileSystemStore.refresh();
  fileSystemStore.setPage(2);
  fileSystemStore.refresh();
  expect(fileSystemStore.getState().page).toBe(2);

  for (const key of files.keys()) if (key.includes('/f0')) files.delete(key);
  fileSystemStore.refresh();
  expect(fileSystemStore.getState().page).toBe(0);
});

it('deletes only when allowed, then lists the folder again', () => {
  fileSystemStore.setFileSystem(seed(2).fs);
  fileSystemStore.refresh();
  const [, first] = fileSystemStore.getState().entries;
  expect(fileSystemStore.deleteEntry(first)).toMatch(/allowDelete/);

  configureFileDelete(true);
  expect(fileSystemStore.deleteEntry(first)).toBeUndefined();
  expect(fileSystemStore.getState().entries.map((it) => it.name)).toEqual(['sub', 'f001.txt']);
});

it('shows a folder it cannot read as an error', () => {
  fileSystemStore.setFileSystem(seed(0).fs);
  fileSystemStore.openFolder('file:///gone/');
  expect(fileSystemStore.getState().error).toBe('No folder at file:///gone/');
});
