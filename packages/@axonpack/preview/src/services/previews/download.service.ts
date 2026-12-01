import { Directory, File } from "expo-file-system";

import {
  IndexEntry,
  ManifestFile,
  Platform,
  fileKey,
} from "../../utils/previews/layout.util";
import { S3Config, s3Fetch } from "../s3/s3.service";
import { forEachAtOnce } from "../../utils/s3/for-each-at-once.util";
import { sha256Hex } from "../../utils/s3/sigv4.util";
import {
  PreviewConfig,
  currentPlatform,
  toS3Config,
} from "../../utils/config/config.util";
import {
  LocalPreview,
  previewDirectory,
  rootDirectory,
  writeLocalPreview,
} from "./local-previews.service";
import { PreviewError, fetchManifest } from "./remote.service";
import { runPostDownload } from "./preview-files.service";

export type DownloadProgress = { bytes: number; totalBytes: number };

// A web export can be hundreds of small files, where one request at a time is mostly waiting.
const DOWNLOADS_AT_ONCE = 8;

/** Where a download of this revision collects its files until all of them are checked. */
const partialDirectory = (
  entry: IndexEntry,
  platform: Platform,
  folder: string,
) =>
  new Directory(
    rootDirectory(),
    folder,
    `.${platform}-partial-${entry.revision}`,
  );

const PART_SUFFIX = ".part";

async function downloadFile(
  s3: S3Config,
  folder: Directory,
  file: ManifestFile,
): Promise<void> {
  // A file gets its real name only once its checksum passed and its write finished, so one already
  // here came from an earlier try. The size check also catches a cut-short file an older version
  // wrote straight to its real name.
  const existing = new File(folder, ...file.path.split("/"));
  if (existing.exists && existing.size === file.size) return;
  const res = await s3Fetch(s3, { method: "GET", key: fileKey(file.sha256) });
  if (!res.ok)
    throw new PreviewError(`Download of ${file.path} failed (${res.status}).`);
  const data = new Uint8Array(await res.arrayBuffer());
  if (sha256Hex(data) !== file.sha256) {
    throw new PreviewError(`${file.path} did not match its checksum.`);
  }
  // Written under a temporary name and renamed after, so a write the app dies in leaves only a
  // `.part` file, which the next try overwrites and `partialBytes` doesn't count.
  const temp = new File(folder, ...`${file.path}${PART_SUFFIX}`.split("/"));
  temp.create({ intermediates: true, overwrite: true });
  await temp.write(data);
  if (existing.exists) existing.delete();
  temp.rename(existing.name);
}

/**
 * The bytes a stopped download of this revision left on the device, so the list can show how far
 * it got and offer Resume. 0 when there is none.
 */
export function partialBytes(
  entry: IndexEntry,
  folder: string = entry.id,
): number {
  const platform = currentPlatform();
  if (!platform) return 0;
  const partial = partialDirectory(entry, platform, folder);
  if (!partial.exists) return 0;
  const sum = (dir: Directory): number =>
    dir
      .list()
      .reduce(
        (total, item) =>
          total +
          (item instanceof Directory
            ? sum(item)
            : item.name.endsWith(PART_SUFFIX)
              ? 0
              : (item.size ?? 0)),
        0,
      );
  return sum(partial);
}

/**
 * Downloads a preview into `preview/<folder>/<platform>/` (the folder is the id unless the copy is
 * another build's, see `folderFor`), eight files at a time. Files go into a
 * hidden folder first and every one is checked against its sha256; only a complete, checked folder
 * is renamed into place. So an interrupted or corrupt download never looks like a preview. The
 * hidden folder is named after the revision and kept after a failure, so the next try of the same
 * revision skips the files it already has. Its file sets come along under `files/<name>/`, then
 * each set's `onPostDownload` runs.
 */
export async function downloadPreview(
  config: PreviewConfig,
  entry: IndexEntry,
  onProgress?: (progress: DownloadProgress) => void,
  folder: string = entry.id,
): Promise<LocalPreview> {
  const platform = currentPlatform();
  if (!platform)
    throw new PreviewError("Previews run on Android and iOS only.");
  const scoped = toS3Config(config);
  // A preview 0.1.0 published has its manifest and files outside the slug folder too.
  const s3 = entry.withoutSlug ? { ...scoped, slug: undefined } : scoped;
  const manifest = await fetchManifest(s3, entry.manifest);
  const totalBytes = manifest.files.reduce((sum, f) => sum + f.size, 0);

  const parent = new Directory(rootDirectory(), folder);
  const partial = partialDirectory(entry, platform, folder);
  // What another revision left can't be reused, since its files may have changed.
  if (parent.exists)
    for (const item of parent.list())
      if (
        item.name.startsWith(`.${platform}-partial`) &&
        item.name !== partial.name
      )
        item.delete();
  if (!partial.exists) partial.create({ intermediates: true });

  let bytes = 0;
  onProgress?.({ bytes, totalBytes });
  // After a failure the files on the way are waited for, and the folder stays for the next try.
  await forEachAtOnce(manifest.files, DOWNLOADS_AT_ONCE, async (file) => {
    await downloadFile(s3, partial, file);
    bytes += file.size;
    onProgress?.({ bytes, totalBytes });
  });
  const destination = previewDirectory(folder, platform);
  if (destination.exists) destination.delete();
  partial.rename(platform);
  // After the rename, since a step such as a path rewrite writes the final folder into the files.
  const onPostDownloadUris = await runPostDownload(
    config,
    folder,
    platform,
    Object.keys(manifest.fileSets ?? {}),
  );

  const local: LocalPreview = {
    id: entry.id,
    platform,
    key: manifest.key,
    revision: entry.revision,
    downloadedAt: new Date().toISOString(),
    entry,
    onPostDownloadUris,
    folder,
  };
  await writeLocalPreview(local);
  return local;
}
