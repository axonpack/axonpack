import {
  IndexEntry,
  Manifest,
  PlatformIndex,
  ROOT_INDEX_KEY,
  RootIndex,
  compatibilityOfKey,
  platformIndexKey,
} from "../../utils/previews/layout.util";
import { S3Config, getJson } from "../s3/s3.service";
import {
  PreviewConfig,
  currentPlatform,
  resolveBuildKey,
  resolveSlug,
  toS3Config,
} from "../../utils/config/config.util";

export class PreviewError extends Error {}

/**
 * The previews published for this exact native build. An empty list when nothing has been
 * published for it yet. Throws when the build cannot be identified or the bucket says no.
 */
export async function fetchPreviews(
  config: PreviewConfig,
): Promise<PlatformIndex> {
  const platform = currentPlatform();
  const key = resolveBuildKey(config);
  if (!platform)
    throw new PreviewError("Previews run on Android and iOS only.");
  if (!key) {
    throw new PreviewError(
      'This build has no compatibility key. Add "@axonpack/preview" to the app config plugins and rebuild, or pass `buildKey`.',
    );
  }
  // Without it the app can't tell its own folder from other apps' in a shared bucket.
  if (!resolveSlug(config)) {
    throw new PreviewError(
      'This build has no app slug. Add "@axonpack/preview" to the app config plugins and rebuild, or pass `slug`.',
    );
  }
  const s3 = toS3Config(config);
  const indexKey = platformIndexKey(platform, key);
  const found = await getJson<PlatformIndex>(s3, indexKey);
  // 0.1.0 published outside the slug folder. Its previews show until the first publish under the
  // slug gives this build a list there. A read key limited to the slug folder gets a 403 there,
  // which only means there is nothing old to show.
  const old = found
    ? null
    : await getJson<PlatformIndex>({ ...s3, slug: undefined }, indexKey).catch(
        () => null,
      );
  if (old) {
    return {
      ...old.data,
      previews: old.data.previews.map((p) => ({ ...p, withoutSlug: true })),
    };
  }
  return (
    found?.data ?? {
      schema: 1,
      platform,
      key,
      compatibility: compatibilityOfKey(key),
      updatedAt: "",
      previews: [],
    }
  );
}

/**
 * The previews published for every other build of this platform with the same compatibility
 * setting, newest first, each with the key of the list it came from. The bucket's `index.json`
 * names the builds, which the CLI keeps in step on every publish and unpublish. Empty when it is
 * missing or can't be read, since these are extras on top of this build's own list.
 */
export async function fetchOtherBuilds(
  config: PreviewConfig,
): Promise<IndexEntry[]> {
  const platform = currentPlatform();
  const key = resolveBuildKey(config);
  if (!platform || !key || !resolveSlug(config)) return [];
  const s3 = toS3Config(config);
  const root = await getJson<RootIndex>(s3, ROOT_INDEX_KEY).catch(() => null);
  const builds = (root?.data.versions ?? []).filter(
    (v) =>
      v.platform === platform &&
      v.key !== key &&
      v.compatibility === compatibilityOfKey(key),
  );
  const lists = await Promise.all(
    builds.map((v) =>
      getJson<PlatformIndex>(s3, v.index)
        .then((found) =>
          (found?.data.previews ?? []).map((p) => ({ ...p, key: v.key })),
        )
        .catch(() => []),
    ),
  );
  return lists
    .flat()
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function fetchManifest(
  s3: S3Config,
  key: string,
): Promise<Manifest> {
  const found = await getJson<Manifest>(s3, key);
  if (!found) throw new PreviewError(`The preview's manifest ${key} is gone.`);
  return found.data;
}
