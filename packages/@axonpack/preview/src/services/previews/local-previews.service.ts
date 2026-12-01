import { Directory, File, Paths } from "expo-file-system";

import {
  FOLDER_KEY_SEPARATOR,
  type IndexEntry,
  type Platform,
} from "../../utils/previews/layout.util";

/**
 * A downloaded preview, as recorded next to its files. It keeps the index entry it was
 * downloaded from, so the list still has a title and changelog after the preview is unpublished.
 */
export type LocalPreview = {
  id: string;
  platform: Platform;
  /** The build key it was published for; it runs only on a build with the same key. */
  key: string;
  revision: string;
  downloadedAt: string;
  entry: IndexEntry;
  /** The folder each file set's `onPostDownload` last ran with, by set name. */
  onPostDownloadUris?: Record<string, string>;
  /**
   * The folder under `preview/` it is in, filled in from where its record was found: the id, or
   * `<id>~<key>` for a copy made for another build (see `folderFor`). Read it with `localFolder`.
   */
  folder?: string;
  /** Set when it threw a fatal error while it ran, built for another build. Cleared by a new download. */
  crash?: { message: string; at: string };
};

export const localFolder = (preview: LocalPreview): string =>
  preview.folder ?? preview.id;

/**
 * The folder a download of (id, key) goes in. Two builds can publish the same id, so a copy made for
 * another build gets its own folder, `<id>~<key>` (git branch names can't hold `~`). This build's
 * copy keeps the plain `<id>` folder, as before, unless a download for another build is already
 * there (made before the app was updated): then it is the one that moves aside. A copy already on
 * the device keeps the folder it is in.
 */
export function folderFor(
  id: string,
  key: string,
  buildKey: string | null,
  local: LocalPreview[],
): string {
  const found = local.find((p) => p.id === id && p.key === key);
  if (found) return localFolder(found);
  const plainTaken = local.some((p) => localFolder(p) === id);
  return key === buildKey && !plainTaken
    ? id
    : `${id}${FOLDER_KEY_SEPARATOR}${key}`;
}

/** The same folder the native side reads: Documents on iOS, the files folder on Android. */
export const rootDirectory = () => new Directory(Paths.document, "preview");

export const previewDirectory = (id: string, platform: Platform) =>
  new Directory(rootDirectory(), id, platform);

const metaFile = (id: string, platform: Platform) =>
  new File(rootDirectory(), id, `${platform}.json`);

export async function writeLocalPreview(preview: LocalPreview): Promise<void> {
  const file = metaFile(localFolder(preview), preview.platform);
  if (!file.exists) file.create({ intermediates: true });
  await file.write(JSON.stringify(preview));
}

/** `id` is the folder: the preview's id, or `<id>~<key>` for another build's copy. */
/**
 * `writeLocalPreview` done before it returns, for a fatal error handler, where the app may be gone
 * before a promise settles. Expo SDK 58 made `write` async and added `writeSync`; before that
 * `write` itself was synchronous.
 */
export function writeLocalPreviewNow(preview: LocalPreview): void {
  const file = metaFile(localFolder(preview), preview.platform);
  if (!file.exists) file.create({ intermediates: true });
  const text = JSON.stringify(preview);
  const writeSync = (file as { writeSync?: (content: string) => void })
    .writeSync;
  if (writeSync) writeSync.call(file, text);
  else Promise.resolve(file.write(text)).catch(() => undefined);
}

export async function readLocalPreview(
  id: string,
  platform: Platform,
): Promise<LocalPreview | null> {
  const file = metaFile(id, platform);
  if (!file.exists || !previewDirectory(id, platform).exists) return null;
  try {
    return { ...(JSON.parse(await file.text()) as LocalPreview), folder: id };
  } catch {
    return null;
  }
}

/** Every downloaded preview for this platform, whatever build it was made for. */
export async function listLocalPreviews(
  platform: Platform,
): Promise<LocalPreview[]> {
  const root = rootDirectory();
  if (!root.exists) return [];
  const previews: LocalPreview[] = [];
  for (const item of root.list()) {
    if (!(item instanceof Directory) || item.name.startsWith(".")) continue;
    const preview = await readLocalPreview(item.name, platform);
    if (preview) previews.push(preview);
  }
  return previews;
}

/**
 * Removes the download's files, its record and what a stopped download left. The folder for the id
 * goes once it is empty.
 */
export function deleteLocalPreview(id: string, platform: Platform): void {
  const folder = previewDirectory(id, platform);
  if (folder.exists) folder.delete();
  const meta = metaFile(id, platform);
  if (meta.exists) meta.delete();
  const parent = new Directory(rootDirectory(), id);
  if (parent.exists)
    for (const item of parent.list())
      if (item.name.startsWith(`.${platform}-partial`)) item.delete();
  if (parent.exists && parent.list().length === 0) parent.delete();
}
