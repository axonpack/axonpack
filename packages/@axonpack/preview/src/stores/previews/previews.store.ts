import { useSyncExternalStore } from "react";

import {
  type OtherBuildsRule,
  PreviewConfig,
  currentPlatform,
  otherBuildsRule,
  previewsConfigured,
  resolveBuildKey,
} from "../../utils/config/config.util";
import type { IndexEntry } from "../../utils/previews/layout.util";
import { buildAllowed } from "../../utils/previews/preview-items.util";
import { buildApp } from "../../services/native/build-info.service";
import {
  downloadPreview,
  partialBytes,
} from "../../services/previews/download.service";
import {
  LocalPreview,
  deleteLocalPreview,
  folderFor,
  listLocalPreviews,
  localFolder,
  writeLocalPreview,
} from "../../services/previews/local-previews.service";
import {
  nativeModule,
  scriptUrl,
  selectedPreviewId,
} from "../../services/native/native.service";
import { runningPreviewId } from "../../utils/previews/running.util";
import { previewBundlePath } from "../../services/previews/select.service";
import {
  fetchOtherBuilds,
  fetchPreviews,
} from "../../services/previews/remote.service";
import { checkFilesFolder } from "../../services/previews/preview-files.service";

export type PreviewsState = {
  loading: boolean;
  error: string | null;
  /** This build's key; downloads made for any other are incompatible. */
  buildKey: string | null;
  /** What the bucket lists for this build. Null until it has answered once. */
  remote: IndexEntry[] | null;
  /**
   * What the bucket lists for other builds of this platform, newest first, each with its `key`.
   * Read only when the config shows other builds (`allowIncompatible`, `allowBuilds`).
   */
  otherBuilds: IndexEntry[];
  /** What the config lets the list do with other builds' previews. */
  otherBuildsRule: OtherBuildsRule;
  /** This build's app version and build number, to tell newer and older builds apart. */
  buildVersion: { appVersion: string; buildNumber: string } | null;
  local: LocalPreview[];
  /**
   * The rest is by folder: the preview's id for this build's previews, `<id>~<key>` for a copy made
   * for another build. Download progress, from 0 to 1.
   */
  downloading: Record<string, number>;
  /** Bytes a stopped download left on the device. */
  partial: Record<string, number>;
  /** The preview the next start loads, or null for the default bundle. */
  activeId: string | null;
  /**
   * The preview that runs now, or null. Not `activeId` when the chosen one did not load: a dev
   * preview server runs instead, or it fell back to the default bundle.
   */
  runningId: string | null;
  /** Previews that stopped before they finished starting, so the default bundle loaded instead. */
  broken: string[];
};

let state: PreviewsState = {
  loading: false,
  error: null,
  buildKey: null,
  remote: null,
  otherBuilds: [],
  otherBuildsRule: { kind: "none" },
  buildVersion: null,
  local: [],
  downloading: {},
  partial: {},
  activeId: null,
  runningId: null,
  broken: [],
};
const listeners = new Set<() => void>();

const set = (patch: Partial<PreviewsState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

const readLocal = async () => {
  const platform = currentPlatform();
  const nativeState = nativeModule()?.state() ?? {};
  const activeId = selectedPreviewId(nativeState);
  set({
    local: platform ? await listLocalPreviews(platform) : [],
    activeId,
    runningId: runningPreviewId({
      activeId,
      loaded: nativeState.loaded,
      scriptUrl: scriptUrl(),
    }),
    broken: nativeState.broken ?? [],
  });
};

/** The folder a preview of (id, key) has or would get; `key` left out means this build's. */
const folderOf = (id: string, key?: string | null) => {
  const k = key ?? state.buildKey;
  return k === null ? id : folderFor(id, k, state.buildKey, state.local);
};

const isOther = (key?: string | null) =>
  key !== undefined && key !== null && key !== state.buildKey;

const findEntry = (id: string, key?: string | null) =>
  isOther(key)
    ? state.otherBuilds.find((p) => p.id === id && p.key === key)
    : state.remote?.find((p) => p.id === id);

const findLocal = (id: string, key?: string | null) => {
  const k = key ?? state.buildKey;
  return state.local.find((p) => p.id === id && p.key === k);
};

const readPartial = () => {
  const partial: Record<string, number> = {};
  for (const entry of [...(state.remote ?? []), ...state.otherBuilds]) {
    // A folder it can't read is no reason to fail the list; the row just offers Download.
    try {
      const folder = folderOf(entry.id, entry.key);
      const bytes = partialBytes(entry, folder);
      if (bytes > 0) partial[folder] = bytes;
    } catch {}
  }
  set({ partial });
};

/** This build's version, or the one its key names when the native side is too old to say. */
const installedVersion = (buildKey: string | null) => {
  const app = buildApp();
  const appVersion =
    app.version ??
    (buildKey?.startsWith("version-") ? buildKey.slice(8) : null);
  return appVersion ? { appVersion, buildNumber: app.buildNumber ?? "" } : null;
};

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const previewsStore = {
  getState: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /**
   * Reads the downloads on the device, then asks the bucket for this build's list. With no bucket
   * URL set it asks nothing, and the list says previews are not set up.
   */
  async refresh(config: PreviewConfig) {
    const buildKey = resolveBuildKey(config);
    const rule = otherBuildsRule(config, buildKey);
    set({
      loading: true,
      error: null,
      buildKey,
      otherBuildsRule: rule,
      buildVersion: installedVersion(buildKey),
    });
    try {
      await readLocal();
      const configured = previewsConfigured(config);
      const [index, otherBuilds] = await Promise.all([
        configured ? fetchPreviews(config) : null,
        configured && rule.kind !== "none" ? fetchOtherBuilds(config) : [],
      ]);
      set({ remote: index?.previews ?? null, otherBuilds, loading: false });
      readPartial();
    } catch (error) {
      set({ loading: false, error: message(error) });
    }
  },

  /**
   * Downloads a preview. `key` is the build it was published for, for another build's copy of the
   * id; left out, this build's.
   */
  async download(config: PreviewConfig, id: string, key?: string | null) {
    const entry = findEntry(id, key);
    const folder = folderOf(id, key);
    if (!entry || folder in state.downloading) return;
    if (isOther(key) && !buildAllowed(state, key as string, entry)) return;
    set({ downloading: { ...state.downloading, [folder]: 0 }, error: null });
    try {
      await downloadPreview(
        config,
        entry,
        ({ bytes, totalBytes }) =>
          set({
            downloading: {
              ...state.downloading,
              [folder]: totalBytes ? bytes / totalBytes : 0,
            },
          }),
        folder,
      );
      // The new copy may not have the fault that broke the old one, so it is offered again.
      const native = nativeModule();
      if (typeof native?.clearBroken === "function") native.clearBroken(folder);
    } catch (error) {
      set({ error: message(error) });
    } finally {
      const { [folder]: _, ...rest } = state.downloading;
      set({ downloading: rest });
      await readLocal();
      readPartial();
    }
  },

  /**
   * Restarts into a preview, downloading it first when it is not on the device, or into the
   * default bundle with null. A preview with an update keeps its downloaded copy until QA updates it.
   * `key` picks another build's copy of the id, when the config allows that build.
   */
  async switchTo(
    config: PreviewConfig,
    id: string | null,
    key?: string | null,
  ) {
    const native = nativeModule();
    const platform = currentPlatform();
    if (!native || !platform) return;
    set({ error: null });
    const other = id !== null && isOther(key);
    if (other && typeof native.selectOtherBuild !== "function") {
      set({
        error:
          "This app's native side is older than @axonpack/preview's JS, so it can't run a preview built for another build. Rebuild the app.",
      });
      return;
    }
    if (id !== null && !findLocal(id, key)) {
      await previewsStore.download(config, id, key);
      if (!findLocal(id, key)) return;
    }
    const local = id === null ? null : (findLocal(id, key) ?? null);
    if (local && other && !buildAllowed(state, local.key, local.entry)) return;
    // A native side older than this JS (an app not rebuilt since the package changed) throws here.
    // The list shows the reason instead of the button silently doing nothing.
    try {
      // Native loads a picked server before any preview, so a server left picked would keep
      // running instead of the preview or the default bundle chosen here.
      if (typeof native.selectLocalServer === "function") {
        native.selectLocalServer(null, null);
      }
      if (local?.crash) {
        const { crash: _, ...rest } = local;
        await writeLocalPreview(rest);
      }
      const bundle = local ? previewBundlePath(localFolder(local)) : null;
      // Native drops a choice whose key is not this build's, unless it was made through
      // selectOtherBuild on this same build.
      if (other && local && bundle)
        native.selectOtherBuild?.(bundle, local.key);
      else native.select(bundle, local?.key ?? null);
      native.reload();
    } catch (error) {
      set({ error: message(error) });
    }
  },

  /**
   * Deletes a download and what a stopped download of it left. If it is the one running, the app
   * goes back to the default bundle first.
   */
  async remove(id: string, key?: string | null) {
    const platform = currentPlatform();
    if (!platform) return;
    const native = nativeModule();
    const folder = folderOf(id, key);
    set({ error: null });
    try {
      if (state.activeId === folder && native) {
        native.select(null, null);
        native.reload();
      }
      deleteLocalPreview(folder, platform);
    } catch (error) {
      set({ error: message(error) });
    }
    await readLocal();
    readPartial();
  },

  clearError: () => set({ error: null }),

  /** Deletes every download made for another native build. */
  async removeIncompatible() {
    for (const preview of state.local) {
      if (preview.key !== state.buildKey)
        await previewsStore.remove(preview.id, preview.key);
    }
  },
};

/**
 * The start's check of the running preview's file sets (see `checkFilesFolder`). An
 * `onPostDownload` that throws there deletes the download, so the list shows the error and the
 * preview as not downloaded, as after a failed download.
 */
export async function checkRunningFiles(config: PreviewConfig) {
  try {
    await checkFilesFolder(config);
  } catch (error) {
    set({ error: message(error) });
    await readLocal();
  }
}

export const usePreviewsState = () =>
  useSyncExternalStore(previewsStore.subscribe, previewsStore.getState);
