import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import {
  BUNDLE_FILE,
  Compatibility,
  IndexEntry,
  Manifest,
  Platform,
  PlatformIndex,
  ROOT_INDEX_KEY,
  RootIndex,
  SCHEMA,
  compatibilityKey,
  fileKey,
  manifestKey,
  platformIndexKey,
  previewInfo,
} from "../../utils/previews/layout.util";
import {
  S3Config,
  deleteObject,
  exists,
  getJson,
  listKeys,
  objectUrl,
  putObject,
} from "../s3/s3.service";
import { previewTitle } from "../../utils/previews/preview-title.util";
import { forEachAtOnce } from "../../utils/s3/for-each-at-once.util";
import { buildBundle } from "./bundle.service";
import { prepareCopy, removeInBackground } from "./copy.service";
import { buildFileSets, readFileSets } from "./file-sets.service";
import { shortChangelog } from "../../utils/publish/changelog.util";
import {
  removePreview,
  syncRootVersion,
  upsertPreview,
} from "../../utils/publish/indexes.util";
import {
  AppConfig,
  appVersionOf,
  buildNumberOf,
  fileSetsOf,
} from "../../utils/config/expo-config.util";
import { fingerprint } from "../cli/project.service";

type Env = NodeJS.ProcessEnv;
const log = (message: string) => process.stdout.write(`${message}\n`);
const mb = (bytes: number) => (bytes / 1e6).toFixed(1);
// Without a terminal (CI), one progress line per this many finished files.
const PROGRESS_EVERY = 20;
// Each file is a HEAD and often a PUT, and over a slow link most of that is waiting on the
// server, so a small file took as long as a big one when they went one at a time.
// S3 has no batch PUT, so more at once is the batch.
const UPLOADS_AT_ONCE = 12;

/**
 * Read, change, write back only if nobody else wrote in between (the ETag still matches), and
 * start over when someone did. This is what keeps two publishes at once from losing an entry.
 */
async function updateJson<T>(
  s3: S3Config,
  key: string,
  change: (current: T | null) => T,
  attempts = 8,
): Promise<T> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const current = await getJson<T>(s3, key);
    const next = change(current?.data ?? null);
    const written = await putObject(s3, key, JSON.stringify(next, null, 2), {
      contentType: "application/json",
      etag: current?.etag ?? null,
    });
    if (written) return next;
    await new Promise((r) =>
      setTimeout(r, 100 * attempt + Math.random() * 200),
    );
  }
  throw new Error(`Gave up writing ${key}: it kept changing under us`);
}

export type PublishOptions = {
  projectRoot: string;
  config: AppConfig;
  compatibility: Compatibility;
  s3: S3Config;
  platforms: Platform[];
  id: string;
  title?: string;
  branch: string;
  commit: string;
  author: string;
  changelog: string;
  entryFile?: string;
  /** The EAS environment the bundle was built with, recorded for the app to show. */
  environment?: string;
  /** The run's temp folder. The copy and each platform's export go in it. */
  work: string;
  /** Build in the project folder itself, with no copy. */
  inPlace?: boolean;
  /** Leave the copy in `work` after the publish, to look inside. */
  keepCopy?: boolean;
};

export async function publish(options: PublishOptions) {
  const { s3, id, projectRoot, work } = options;
  const title = options.title || previewTitle(id);
  const publishedAt = new Date().toISOString();
  const folders = fileSetsOf(options.config);
  // Before the bundle, so a missing folder stops the publish early.
  const fileSets = (root: string, env: Env) => {
    buildFileSets(root, folders, env);
    const sets = readFileSets(root, folders, !options.inPlace);
    for (const [name, set] of Object.entries(sets.fileSets ?? {}))
      log(`files ${name}: ${set.files} files from ${folders[name].folder}`);
    return sets;
  };
  const copy = join(work, "copy");
  // Not when it stopped before copying, as with no lockfile or a package manager it can't use.
  const withHint = (error: unknown) => {
    if (
      !options.inPlace &&
      !options.keepCopy &&
      existsSync(copy) &&
      error instanceof Error
    )
      error.message += "\nRun again with --keep-copy to look inside the copy.";
    return error;
  };
  const removeCopy = (published: boolean) => {
    if (options.inPlace || !existsSync(copy)) return;
    if (options.keepCopy) log(`kept the copy at ${copy}`);
    else if (published) {
      removeInBackground(copy, `${work}-copy`);
      log("deleting the copy in the background");
    } else {
      rmSync(copy, { recursive: true, force: true });
      log("removed the copy");
    }
  };

  // One copy for every platform: one install, one run of the hooks, one file-set build. With
  // both platforms the hooks see EAS_BUILD_PLATFORM=all; each export still gets its own.
  let root = projectRoot;
  let env: Env = { ...process.env, PREVIEW_PUBLISH: "1" };
  let sets: ReturnType<typeof readFileSets>;
  try {
    if (!options.inPlace)
      ({ appDir: root, env } = prepareCopy({
        projectRoot,
        dest: copy,
        platform: options.platforms.length === 1 ? options.platforms[0] : "all",
      }));
    sets = fileSets(root, env);
  } catch (error) {
    removeCopy(false);
    throw withHint(error);
  }

  const build = async (platform: Platform) => {
    try {
      log(`\n${platform}: building ${id}`);
      return await buildBundle(root, platform, {
        // Given from the project root, so it moves to the same place in the copy.
        entryFile:
          options.entryFile &&
          join(
            root,
            relative(projectRoot, resolve(projectRoot, options.entryFile)),
          ),
        outDir: join(work, `${platform}-out`),
        env: options.inPlace ? env : { ...env, EAS_BUILD_PLATFORM: platform },
      });
    } catch (error) {
      throw withHint(error);
    }
  };

  // A file both platforms carry, such as a web export, goes up once. Only the platform that sent
  // it is told true, so it counts as new in one summary, not in both.
  const uploads = new Map<string, Promise<boolean>>();
  const upload = async (file: { sha256: string; absolutePath: string }) => {
    const sent = uploads.get(file.sha256);
    if (sent) return sent.then(() => false);
    const sending = (async () => {
      if (await exists(s3, fileKey(file.sha256))) return false;
      await putObject(
        s3,
        fileKey(file.sha256),
        readFileSync(file.absolutePath),
      );
      return true;
    })();
    uploads.set(file.sha256, sending);
    return sending;
  };

  // Side by side. A platform that fails doesn't stop the other, and the copy goes once both are done.
  const results = await Promise.allSettled(
    options.platforms.map(async (platform) => {
      const { files: bundleFiles, hermesVersion } = await build(platform);
      // Uploaded, downloaded, checked and counted in the revision like any bundle file.
      const files = [...bundleFiles, ...sets.files];
      // From the user's folder, as eas-cli does it, never from the copy.
      const fp = await fingerprint(projectRoot, platform);
      const version = appVersionOf(options.config, platform);
      const key = compatibilityKey(
        options.compatibility,
        options.compatibility === "appVersion" ? version : fp,
      );

      const total = files.reduce((sum, f) => sum + f.size, 0);
      // Two platforms redrawing one terminal line would garble it, so they print lines instead.
      const tty = process.stdout.isTTY && options.platforms.length === 1;
      let uploaded = 0;
      let finished = 0;
      let done = 0;
      let latest = "";
      const progress = () =>
        `${platform}: uploading ${finished}/${files.length} (${mb(done)}/${mb(total)} MB) ${latest}`;
      const redraw = () => {
        // Cut to the terminal's width: a line that wraps can't be redrawn in place.
        if (tty)
          process.stdout.write(
            `\r\x1b[K${progress().slice(0, (process.stdout.columns || 80) - 1)}`,
          );
      };
      try {
        await forEachAtOnce(files, UPLOADS_AT_ONCE, async (file) => {
          latest = file.path;
          redraw();
          if (await upload(file)) uploaded++;
          finished++;
          done += file.size;
          redraw();
          if (!tty && finished % PROGRESS_EVERY === 0) log(progress());
        });
      } catch (error) {
        // Keep the last line, so the error printed under it shows how far it got.
        if (tty) process.stdout.write("\n");
        throw error;
      }
      if (tty) process.stdout.write("\r\x1b[K");
      log(
        `${platform}: ${files.length} files, ${uploaded} new, ${files.length - uploaded} already in the bucket`,
      );

      const info = previewInfo(
        {
          id,
          title,
          branch: options.branch,
          commit: options.commit,
          author: options.author,
          publishedAt,
          appVersion: version,
          buildNumber: buildNumberOf(options.config, platform),
          compatibility: options.compatibility,
          fingerprint: fp,
          ...(sets.fileSets && { fileSets: sets.fileSets }),
        },
        options.environment,
      );
      const manifest: Manifest = {
        schema: SCHEMA,
        ...info,
        platform,
        key,
        bundle: BUNDLE_FILE[platform],
        hermesVersion,
        changelog: options.changelog,
        files: files.map(({ path, sha256, size }) => ({ path, sha256, size })),
      };
      const manifestPath = manifestKey(platform, key, id);
      await putObject(s3, manifestPath, JSON.stringify(manifest, null, 2), {
        contentType: "application/json",
      });

      const entry: IndexEntry = {
        ...info,
        revision: createHash("sha256")
          .update(
            manifest.files
              .map((f) => `${f.path}:${f.sha256}`)
              .sort()
              .join("\n"),
          )
          .digest("hex")
          .slice(0, 16),
        size: total,
        changelog: shortChangelog(options.changelog),
        manifest: manifestPath,
      };
      // Last, so an app never sees an entry whose files are not all there yet.
      const index = await updateJson<PlatformIndex>(
        s3,
        platformIndexKey(platform, key),
        (current) =>
          upsertPreview(
            current,
            platform,
            { key, compatibility: options.compatibility },
            entry,
            publishedAt,
          ),
      );
      await updateJson<RootIndex>(s3, ROOT_INDEX_KEY, (root) =>
        syncRootVersion(root, index, publishedAt),
      );
      log(`${platform}: published ${id} for build ${key}`);
      log(`${platform}: ${objectUrl(s3, platformIndexKey(platform, key))}`);
    }),
  );
  const failed = results.find(
    (r): r is PromiseRejectedResult => r.status === "rejected",
  );
  removeCopy(!failed);
  if (failed) throw failed.reason;
}

/**
 * One preview to unpublish, or only some of its copies. The same id can be published for several
 * builds and environments (a branch with two pull requests into different base branches).
 */
export type UnpublishTarget = {
  id: string;
  /**
   * Only the copies published with this EAS environment, or with null those published without
   * one. Left out, every copy.
   */
  environment?: string | null;
  /** Only the copy in this build key's lists. Left out, every build's. */
  key?: string;
  /** Only these lists: one row of `preview list`, as the checklist ticks it. */
  listed?: { platform: Platform; key: string }[];
};

const matchesEnvironment = (
  entry: { environment?: string } | undefined,
  environment: UnpublishTarget["environment"],
) =>
  entry !== undefined &&
  (environment === undefined || (entry.environment ?? null) === environment);

const describeTarget = (target: UnpublishTarget) =>
  [
    target.id,
    target.environment !== undefined &&
      `(environment ${target.environment ?? "none"})`,
    target.key && `(build ${target.key})`,
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Removes each preview from every build's list, or with `environment` or `key` only the copies
 * that match. Its files stay until `prune`. A preview no list has only gets a warning: CI
 * unpublishes on every closed pull request, published or not.
 */
export async function unpublish(
  s3: S3Config,
  targets: (string | UnpublishTarget)[],
) {
  const root = await getJson<RootIndex>(s3, ROOT_INDEX_KEY);
  const now = new Date().toISOString();
  const found: { target: UnpublishTarget; indexes: string[] }[] = [];
  for (const t of targets) {
    const target = typeof t === "string" ? { id: t } : t;
    let indexes = (root?.data.versions ?? [])
      .filter((v) => v.previews.some((p) => p.id === target.id))
      .filter((v) => !target.key || v.key === target.key)
      .filter(
        (v) =>
          !target.listed ||
          target.listed.some(
            (l) => l.platform === v.platform && l.key === v.key,
          ),
      )
      .map((v) => v.index);
    // index.json doesn't record the environment, so each build's own list is read for it.
    if (target.environment !== undefined) {
      const lists = await Promise.all(
        indexes.map((key) => getJson<PlatformIndex>(s3, key)),
      );
      indexes = indexes.filter((_, i) =>
        matchesEnvironment(
          lists[i]?.data.previews.find((p) => p.id === target.id),
          target.environment,
        ),
      );
    }
    if (indexes.length === 0)
      process.stderr.write(
        `warning: ${describeTarget(target)} is not published. Run \`preview list\` to see the published ids.\n`,
      );
    else found.push({ target, indexes });
  }
  for (const { target, indexes } of found)
    for (const key of indexes) {
      let removed = false;
      const index = await updateJson<PlatformIndex>(s3, key, (current) => {
        if (!current)
          throw new Error(`${key} is listed in ${ROOT_INDEX_KEY} but missing`);
        // Checked again here: another run may have changed the list since it was read.
        removed = matchesEnvironment(
          current.previews.find((p) => p.id === target.id),
          target.environment,
        );
        return removed ? removePreview(current, target.id, now) : current;
      });
      if (!removed) continue;
      await deleteObject(s3, manifestKey(index.platform, index.key, target.id));
      await updateJson<RootIndex>(s3, ROOT_INDEX_KEY, (current) =>
        syncRootVersion(current, index, now),
      );
      log(`unpublished ${describeTarget(target)} from ${key}`);
    }
  if (found.length > 1) log(`unpublished ${found.length} previews`);
}

/** Deletes every file that no manifest refers to. */
export async function prune(s3: S3Config) {
  const referenced = new Set<string>();
  for (const key of await listKeys(s3, "previews/")) {
    const manifest = await getJson<Manifest>(s3, key);
    manifest?.data.files.forEach((f) => referenced.add(fileKey(f.sha256)));
  }
  let removed = 0;
  for (const key of await listKeys(s3, "files/")) {
    if (referenced.has(key)) continue;
    await deleteObject(s3, key);
    removed++;
  }
  log(`pruned ${removed} files, kept ${referenced.size}`);
}
