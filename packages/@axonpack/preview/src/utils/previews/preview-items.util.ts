import type { IndexEntry } from "./layout.util";
import {
  type LocalPreview,
  localFolder,
  folderFor,
} from "../../services/previews/local-previews.service";
import type { PreviewsState } from "../../stores/previews/previews.store";
import type { CompatibilityPolicy } from "../config/config.util";
import { compareBuilds } from "./versions.util";

export type PreviewStatus =
  | "available"
  | "downloading"
  | "paused"
  | "downloaded"
  | "update-available"
  | "unpublished"
  | "broken"
  | "crashed";

export type PreviewItem = {
  id: string;
  /** The build key it was published for. */
  key: string;
  /** Its folder on the device, downloaded or not: the id, or `<id>~<key>` for another build's copy. */
  folder: string;
  /** The bucket's entry, or the one saved with the download once it is unpublished. */
  entry: IndexEntry;
  status: PreviewStatus;
  /** 0 to 1 while downloading, or how far a paused download got. */
  progress: number | null;
  active: boolean;
  local: LocalPreview | null;
  /** Published for another native build than this one. */
  otherBuild: boolean;
  /**
   * It can be downloaded and switched to. False only for another build the config does not
   * allow: then a download can only be deleted.
   */
  allowed: boolean;
  /** What it threw when it crashed while running, built for another build. */
  crash: string | null;
  /** The bucket lists it now. A download that isn't listed can't be downloaded again. */
  listed: boolean;
};

/**
 * Previews of other builds, grouped. `other` are the ones the policy lets run, `older` the ones
 * made for an older app version than this one, which it doesn't.
 */
export type PreviewSection = {
  kind: "other" | "older";
  /** The config lets QA download and switch to these. */
  allowed: boolean;
  items: PreviewItem[];
};

type BuildVersion = { appVersion: string; buildNumber: string };

/**
 * Whether the policy lets a preview of another build run. The app version recorded in the entry
 * decides, in either compatibility mode, since a fingerprint can't be put in order.
 */
const policyAllows = (
  policy: CompatibilityPolicy,
  entry: BuildVersion,
  build: BuildVersion | null,
) =>
  policy === "any" ||
  (policy === "newer" && (!build || compareBuilds(entry, build) >= 0));

/**
 * Whether the config lets the app run a preview built for `key`, published as `entry`. This build's
 * own always runs.
 */
export function buildAllowed(
  state: Pick<
    PreviewsState,
    "buildKey" | "compatibilityPolicy" | "buildVersion"
  >,
  key: string,
  entry: BuildVersion,
): boolean {
  return (
    key === state.buildKey ||
    policyAllows(state.compatibilityPolicy, entry, state.buildVersion)
  );
}

const newestFirst = (a: PreviewItem, b: PreviewItem) =>
  b.entry.publishedAt.localeCompare(a.entry.publishedAt);

/**
 * The list QA sees: everything the bucket offers this build, plus downloads it no longer lists
 * (unpublished). Other builds' previews go to `sections` unless the policy is `strict`, one item per
 * id and build key, so the same id from two builds stays two items. Otherwise downloads for
 * another build go to `incompatible`, delete-only. Nothing expires.
 */
export function previewItems(state: PreviewsState): {
  items: PreviewItem[];
  incompatible: LocalPreview[];
  sections: PreviewSection[];
} {
  const policy = state.compatibilityPolicy;
  const buildKey = state.buildKey;
  const remote = state.remote ?? [];
  const others = state.otherBuilds;

  const item = (
    entry: IndexEntry,
    key: string,
    local: LocalPreview | null,
    listed: boolean,
  ): PreviewItem => {
    const own = key === (buildKey ?? "");
    const folder = local
      ? localFolder(local)
      : folderFor(entry.id, key, buildKey, state.local);
    const downloading = state.downloading[folder] ?? null;
    // A stopped download of this revision, unless this revision is already on the device.
    const partial =
      downloading === null && listed && local?.revision !== entry.revision
        ? (state.partial[folder] ?? 0)
        : 0;
    let status: PreviewStatus = "available";
    if (downloading !== null) status = "downloading";
    else if (partial > 0) status = "paused";
    // Ahead of broken: a new revision may be the fix, and only this status offers Update.
    else if (local && listed && local.revision !== entry.revision)
      status = "update-available";
    else if (local && state.broken.includes(folder)) status = "broken";
    else if (local?.crash) status = "crashed";
    else if (local && !listed && state.remote !== null) status = "unpublished";
    else if (local) status = "downloaded";
    return {
      id: entry.id,
      key,
      folder,
      entry,
      status,
      progress:
        partial > 0 ? Math.min(1, partial / (entry.size || 1)) : downloading,
      active: state.runningId === folder,
      local,
      otherBuild: !own,
      allowed: own || buildAllowed(state, key, entry),
      crash: local?.crash?.message ?? null,
      listed,
    };
  };

  const compatible = state.local.filter((p) => p.key === buildKey);
  const localById = new Map(compatible.map((p) => [p.id, p]));
  const items = remote.map((entry) =>
    item(entry, buildKey ?? "", localById.get(entry.id) ?? null, true),
  );
  for (const local of compatible) {
    if (!remote.some((entry) => entry.id === local.id))
      items.push(item(local.entry, local.key, local, false));
  }

  const otherLocal = state.local.filter((p) => p.key !== buildKey);
  if (policy === "strict")
    return { items, incompatible: otherLocal, sections: [] };

  const same = (id: string, key: string) => (p: { id: string; key?: string }) =>
    p.id === id && p.key === key;
  const otherItems = others.map((entry) =>
    item(
      entry,
      entry.key ?? "",
      otherLocal.find(same(entry.id, entry.key ?? "")) ?? null,
      true,
    ),
  );
  for (const local of otherLocal)
    if (!others.some(same(local.id, local.key)))
      otherItems.push(item(local.entry, local.key, local, false));

  const sections: PreviewSection[] = [];
  for (const allowed of [true, false]) {
    const inSection = otherItems
      .filter((i) => i.allowed === allowed)
      .sort(newestFirst);
    if (inSection.length > 0)
      sections.push({
        kind: allowed ? "other" : "older",
        allowed,
        items: inSection,
      });
  }
  return { items, incompatible: [], sections };
}
