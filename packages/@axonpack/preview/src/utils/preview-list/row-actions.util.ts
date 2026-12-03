import type { PreviewItem } from "../previews/preview-items.util";

/** A preview row's one main button. */
export type PreviewRowMain = "download" | "resume" | "update" | "switch";

/**
 * The main button a preview row gets in the list, if any. A build the config doesn't allow only
 * keeps Delete.
 */
export function previewRowMain(
  item: Pick<PreviewItem, "allowed" | "status" | "active">,
): PreviewRowMain | null {
  if (!item.allowed) return null;
  if (item.status === "available") return "download";
  if (item.status === "paused") return "resume";
  if (item.status === "update-available") return "update";
  return item.status === "downloading" || item.active ? null : "switch";
}

/** Whether the row gets Delete. A paused one may have nothing downloaded, but its stopped download still takes space. */
export const previewRowCanDelete = (
  item: Pick<PreviewItem, "local" | "status">,
): boolean =>
  (item.local !== null || item.status === "paused") &&
  item.status !== "downloading";
