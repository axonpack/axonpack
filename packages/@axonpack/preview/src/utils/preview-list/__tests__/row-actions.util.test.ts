import type { PreviewItem } from "../../previews/preview-items.util";
import { previewRowCanDelete, previewRowMain } from "../row-actions.util";

const row = (status: PreviewItem["status"], more: Partial<PreviewItem> = {}) =>
  ({
    status,
    allowed: true,
    active: false,
    local: null,
    ...more,
  }) as PreviewItem;

test("the main button a row gets, by status", () => {
  expect(previewRowMain(row("available"))).toBe("download");
  expect(previewRowMain(row("paused"))).toBe("resume");
  expect(previewRowMain(row("update-available"))).toBe("update");
  expect(previewRowMain(row("downloaded"))).toBe("switch");
  expect(previewRowMain(row("downloaded", { active: true }))).toBe(null);
  expect(previewRowMain(row("downloading"))).toBe(null);
  expect(previewRowMain(row("available", { allowed: false }))).toBe(null);
});

test("Delete for what is on the device or paused, never mid-download", () => {
  const local = {} as PreviewItem["local"];
  expect(previewRowCanDelete(row("downloaded", { local }))).toBe(true);
  expect(previewRowCanDelete(row("paused"))).toBe(true);
  expect(previewRowCanDelete(row("downloading", { local }))).toBe(false);
  expect(previewRowCanDelete(row("available"))).toBe(false);
});
