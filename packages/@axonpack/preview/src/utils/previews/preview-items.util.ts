import type { IndexEntry } from "./layout.util";
import type { LocalPreview } from "../../services/previews/local-previews.service";
import type { PreviewsState } from "../../stores/previews/previews.store";

export type PreviewStatus =
  | "available"
  | "downloading"
  | "paused"
  | "downloaded"
  | "update-available"
  | "unpublished"
  | "broken";

export type PreviewItem = {
  id: string;
  /** The bucket's entry, or the one saved with the download once it is unpublished. */
  entry: IndexEntry;
  status: PreviewStatus;
  /** 0 to 1 while downloading, or how far a paused download got. */
  progress: number | null;
  active: boolean;
  local: LocalPreview | null;
};

/**
 * The list QA sees for this build: everything the bucket offers, plus downloads it no longer lists
 * (unpublished). Downloads for another build go to `incompatible` instead; nothing expires.
 */
export function previewItems(state: PreviewsState): {
  items: PreviewItem[];
  incompatible: LocalPreview[];
} {
  const compatible = state.local.filter((p) => p.key === state.buildKey);
  const incompatible = state.local.filter((p) => p.key !== state.buildKey);
  const localById = new Map(compatible.map((p) => [p.id, p]));
  const remote = state.remote ?? [];

  const item = (
    entry: IndexEntry,
    local: LocalPreview | null,
    listed: boolean,
  ): PreviewItem => {
    const downloading = state.downloading[entry.id] ?? null;
    // A stopped download of this revision, unless this revision is already on the device.
    const partial =
      downloading === null && listed && local?.revision !== entry.revision
        ? (state.partial[entry.id] ?? 0)
        : 0;
    let status: PreviewStatus = "available";
    if (downloading !== null) status = "downloading";
    else if (partial > 0) status = "paused";
    // Ahead of broken: a new revision may be the fix, and only this status offers Update.
    else if (local && listed && local.revision !== entry.revision)
      status = "update-available";
    else if (local && state.broken.includes(entry.id)) status = "broken";
    else if (local && !listed && state.remote !== null) status = "unpublished";
    else if (local) status = "downloaded";
    return {
      id: entry.id,
      entry,
      status,
      progress:
        partial > 0 ? Math.min(1, partial / (entry.size || 1)) : downloading,
      active: state.runningId === entry.id,
      local,
    };
  };

  const items = remote.map((entry) =>
    item(entry, localById.get(entry.id) ?? null, true),
  );
  for (const local of compatible) {
    if (!remote.some((entry) => entry.id === local.id))
      items.push(item(local.entry, local, false));
  }
  return { items, incompatible };
}
